// Район без уроков: дорога отходит вправо и идёт рядом с рассказом о районе.
import { type Frame, sizesOf } from './frame.ts'
import { bezier, sweep, withLength } from './geometry.ts'
import { type Place, softOf } from './lay-road.ts'
import { gateObstacle, layTail, ticketObstacles } from './tail.ts'
import type { RoadLayout } from './types.ts'

/** Место для рассказа: левый край, ширина, ширина первой строки. x: где идёт дорога. */
export function roomForStory(frame: Frame, vista: { x: number; wide: number }) {
  const { phone, width } = frame
  const x = phone ? 88 : width / 2 - (width < 900 ? 108 : 138)
  const left = -width / 2 + (width < 900 ? 24 : 42)
  return {
    x,
    left,
    wide: x - sizesOf(frame).road / 2 - 34 - left,
    top: vista.x - vista.wide / 2 - 40 - left,
  }
}

/** bottom: где кончается рассказ. */
export function layPlain({ frame, vista, tail: toGate = layTail }: Place, bottom: number): RoadLayout {
  const { phone, width } = frame
  const sizes = sizesOf(frame)
  const { x } = roomForStory(frame, vista)
  const far = Math.max(bottom, 520)
  const start = phone
    ? bezier([vista.x, 0], [vista.x, bottom * 0.42], [x, bottom * 0.46], [x, bottom])
    : bezier([vista.x, 0], [vista.x, 170], [x, 130], [x, 340])
  if (!phone)
    for (let y = 340, k = 0; y < far; k++) {
      const parts = Math.max(1, Math.round((far - y) / 380))
      const height = (far - y) / parts
      const odd = k % 2 === 1
      start.push(...sweep(odd ? x + 26 : x, y, parts === 1 || odd ? x : x + 26, height).slice(1))
      y += height
    }
  const tail = toGate(x, far, frame, 0)
  const road = withLength([...start, ...tail.points.slice(1)])
  return {
    frame,
    vista,
    sizes,
    stops: [],
    signs: [],
    branches: [],
    stream: null,
    road,
    length: road.at(-1)!.l,
    gate: tail.gate,
    ticket: tail.ticket,
    low: tail.low,
    half: width / 2 - 20,
    hard: [
      gateObstacle(tail.gate),
      ...ticketObstacles(tail.ticket),
      { x: -width / 2, y: -50, w: phone ? width : x - sizes.road / 2 - 20 + width / 2, h: bottom },
    ],
    soft: softOf(road, sizes.road),
  }
}
