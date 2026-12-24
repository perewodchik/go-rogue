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
import { gateObstacle, layTail, type LayTail, ticketObstacles } from './tail.ts'
import type { Obstacle, PlacedStop, RoadLayout, Stop } from './types.ts'

export interface Place {
  frame: Frame
  vista: Vista
  terrain: Terrain
  /** Свой конец дороги: им сверяемся с прототипом. */
  tail?: LayTail
}

export function layRoad(
  steps: Stop[],
  { frame, vista, terrain, tail: toGate = layTail }: Place,
  ruler: Ruler,
): RoadLayout {
  const sizes = sizesOf(frame)
  const crossing = crossingOf(steps, terrain)
  const { road, stops } = layArcs(steps, frame, sizes, vista, crossing)
  const last = stops.at(-1)!
  const tail = toGate(last.x, last.y, frame, last.r)
  const whole = withLength([...road.filter((point) => point.l < last.l), ...tail.points])
  const soft = softOf(whole, sizes.road)
  const hard: Obstacle[] = [...stonesOf(stops), gateObstacle(tail.gate), ...ticketObstacles(tail.ticket)]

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
    ticket: tail.ticket,
    low: tail.low,
    half: halfOf(frame),
    hard,
    soft,
  }
}

/** Камни шагов. У соперника сбоку ещё отметка победы. */
const stonesOf = (stops: PlacedStop[]): Obstacle[] => [
  ...stops.map(({ x, y, r, id }) => ({ ...around(x, y, r + 6), owner: id })),
  ...stops
    .filter((stop) => stop.kind === 'duel')
    .map(({ x, y, r }) => ({ x: x + r * 0.34, y: y + r * 0.4, w: r * 0.8, h: r * 0.7 })),
]
/** Полотно дороги: подпись может на него зайти, но лучше не надо. */
export const softOf = (road: { x: number; y: number }[], width: number) =>
  road.filter((_, i) => i % 3 === 0).map(({ x, y }) => around(x, y, width / 2 + 6))
