// Раскладка района: дорога, шаги, вывески, ветки, подписи. Чистая функция от шагов, ширины и линейки.
import type { Terrain } from '../terrain.ts'
import { crossingOf, halfOf, layArcs } from './arcs.ts'
import { layBranches } from './branches.ts'
import { type Frame, sizesOf, type Vista } from './frame.ts'
import { around, withLength } from './geometry.ts'
import { layLabels } from './labels.ts'
import type { Ruler } from './ruler.ts'
import { laySigns } from './signs.ts'
import { layStream } from './stream.ts'
import { layTail } from './tail.ts'
import type { Obstacle, PlacedStop, RoadLayout, Stop } from './types.ts'

export interface Place {
  frame: Frame
  vista: Vista
  terrain: Terrain
}

export function layRoad(steps: Stop[], { frame, vista, terrain }: Place, ruler: Ruler): RoadLayout {
  const sizes = sizesOf(frame)
  const crossing = crossingOf(steps, terrain)
  const { road, stops } = layArcs(steps, frame, sizes, vista, crossing)
  const last = stops.at(-1)!
  const tail = layTail(last.x, last.y, frame, last.r, last)
  const whole = withLength([...road.filter((point) => point.l < last.l), ...tail.points])
  const soft = softOf(whole, sizes.road)
  const hard: Obstacle[] = [...stonesOf(stops), ...tail.hard]

  const { signs, obstacles } = laySigns(stops, road, { frame, sizes, kerb: !!terrain.kerb, ruler })
  hard.push(...obstacles)
  const water =
    crossing > 0
      ? layStream([stops[crossing - 1]!, stops[crossing]!], road, { frame, sizes, kind: terrain.river!.kind })
      : null
  if (water) hard.push(...water.obstacles)
  const branches = layBranches(stops, { frame, sizes, ruler, hard, soft })
  return {
    frame,
    vista,
    sizes,
    stops: layLabels(stops, { frame, ruler, hard, soft }),
    signs,
    branches,
    stream: water?.stream ?? null,
    road: whole,
    length: whole.at(-1)!.l,
    gate: tail.gate,
    badge: tail.badge,
    low: tail.low,
    half: halfOf(frame),
    hard,
    soft,
  }
}

/**
 * Камни шагов. У соперника сбоку ещё отметка победы, у урока кружочек статьи: место держим заранее,
 * чтобы подписи не прыгали.
 */
const stonesOf = (stops: PlacedStop[]): Obstacle[] => [
  ...stops.map(({ x, y, r, id }) => ({ ...around(x, y, r + 6), owner: id })),
  ...stops
    .filter((stop) => stop.kind === 'duel')
    .map(({ x, y, r }) => ({ x: x + r * 0.34, y: y + r * 0.4, w: r * 0.8, h: r * 0.7 })),
  ...stops
    .filter((stop) => stop.page)
    .map(({ x, y, r, id }) => ({
      ...around(x + r * PAGE_AT, y + r * PAGE_AT, PAGE_SIZE / 2 + 3),
      owner: `${id}-page`,
    })),
]
/** Кружочек статьи: на сколько радиусов камня сдвинут вправо и вниз и его ширина. */
export const PAGE_AT = 0.8
export const PAGE_SIZE = 34
/** Полотно дороги: подпись может на него зайти, но лучше не надо. */
export const softOf = (road: { x: number; y: number }[], width: number) =>
  road.filter((_, i) => i % 3 === 0).map(({ x, y }) => around(x, y, width / 2 + 6))
