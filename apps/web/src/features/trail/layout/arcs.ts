// Дорога идёт дугами: на телефоне почти на всю ширину, на компьютере спокойной волной.
// Сколько дуг нужно, решает длина: шаги должны лечь ровно.
// Последняя дуга всегда уходит влево, к концу дороги.
import type { Terrain } from '../terrain.ts'
import type { Frame, Sizes, Vista } from './frame.ts'
import { bezier, type Point, type RoadPoint, sweep, walk, withLength } from './geometry.ts'
import { lastX } from './tail.ts'
import type { PlacedStop, Stop } from './types.ts'

/** Половина ширины, в которой живут подписи. */
export const halfOf = ({ width, phone }: Frame): number => width / 2 - (phone ? 10 : 20)

/** Насколько каждая следующая дуга уходит в сторону. */
const REACH = [1, 0.94, 1, 0.9]
/** Дальше от середины дорога на компьютере не уходит. */
const CALM = 200
/** Число дуг чётное: первая вправо, последняя влево. */
const ARCS = { from: 2, to: 24, by: 2 }
const STRETCH = { from: 0.88, to: 1.6, by: 0.06 }

interface Trace {
  points: RoadPoint[]
  length: number
}
function trace(count: number, stretch: number, frame: Frame, sizes: Sizes, start: number): Trace {
  const half = halfOf(frame)
  const reach = frame.phone ? half - 88 : Math.min(half - 186, CALM)
  const points: Point[] = []
  let x = start
  let y = 0
  for (let i = 0; i < count; i++) {
    const toX = i === count - 1 ? lastX(frame) : (i % 2 ? -1 : 1) * reach * REACH[i % 4]!
    const across = Math.abs(toX - x)
    const height = Math.max(stretch * Math.PI * Math.sqrt((across * sizes.arc) / 2), across * 0.8, 150)
    const part = i
      ? sweep(x, y, toX, height)
      : bezier([x, y], [x, y + height * 0.42], [toX, y + height * 0.46], [toX, y + height])
    points.push(...(i ? part.slice(1) : part))
    x = toX
    y += height
  }
  const road = withLength(points)
  return { points: road, length: road.at(-1)!.l }
}

const radius = ({ kind, boss }: Stop, sizes: Sizes) =>
  boss ? sizes.boss : kind === 'duel' ? sizes.duel : sizes.stone

/** Сколько пройти от шага до шага, пока дорогу не растянули. */
function gapsOf(stops: Stop[], frame: Frame, sizes: Sizes, crossing: number): number[] {
  const { phone } = frame
  const extra = (stop: Stop) => radius(stop, sizes) - sizes.stone
  return stops.map((stop, i) => {
    const before = stops[i - 1]
    if (!before) return 0
    return (
      sizes.step +
      extra(stop) +
      extra(before) +
      (stop.sign ? (phone ? 96 : 150) : 0) +
      (i === crossing ? (phone ? 118 : 160) : 0) +
      (phone && before.branch ? 34 : 0) +
      (phone && stop.branch ? 18 : 0)
    )
  })
}

/** Номер шага, перед которым дорогу пересекает вода. */
export function crossingOf(stops: Stop[], { river }: Terrain): number {
  const after = river ? stops.findIndex((stop) => stop.id === river.after) : -1
  return after < 0 ? -1 : after + 1
}

export function layArcs(
  stops: Stop[],
  frame: Frame,
  sizes: Sizes,
  vista: Vista,
  crossing: number,
): { road: RoadPoint[]; stops: PlacedStop[] } {
  const gaps = gapsOf(stops, frame, sizes, crossing)
  const need = gaps.reduce((sum, gap) => sum + gap, 0)
  const lead = frame.phone ? 96 : 150
  let best = { cost: Infinity, scale: 1, points: [] as RoadPoint[] }
  for (let count = ARCS.from; count < ARCS.to; count += ARCS.by)
    for (let stretch = STRETCH.from; stretch < STRETCH.to; stretch += STRETCH.by) {
      const { points, length } = trace(count, stretch, frame, sizes, vista.x)
      const scale = (length - lead) / need
      const cost = Math.abs(Math.log(scale)) * 3 + Math.abs(stretch - 1) * 0.8
      if (scale > 0.9 && cost < best.cost) best = { cost, scale, points }
    }
  let l = lead
  const placed = stops.map((stop, index) => {
    l += gaps[index]! * best.scale
    const { x, y, tx, ty } = walk(best.points, l)
    return { ...stop, index, l, x: Math.round(x), y: Math.round(y), tx, ty, r: radius(stop, sizes) }
  })
  return { road: best.points, stops: placed }
}
