// Горловина: у рисунка дорога шире и другой формы, чем наша. Края плавно сходятся от одной к другой.
import type { Vista } from '../layout/frame.ts'
import type { Box, Point } from '../layout/geometry.ts'
import type { Mouth } from '../terrain.ts'
import { round } from './drawings/brush.ts'

/** Рисунок и дорога заходят друг на друга, чтобы между ними не было щели. */
const OVERLAP = 4
const STEPS = 6
/** Как долго края ещё расходятся, прежде чем повернуть к нашей дороге. */
const BOW = 40

/** Чем шире дорога на рисунке, тем длиннее горловина. */
export function mouthReach({ mouth, x }: Vista): number {
  const spread = Math.max(x - mouth.left, mouth.right - x)
  return Math.min(420, Math.max(150, 70 + spread * 1.4))
}

/** Край дороги: точки идут от рисунка вниз. Те, что внутри горловины, заменяет кривая. */
export function joinEdge(points: readonly Point[], mouth: Mouth, side: 0 | 1, reach: number): Point[] {
  const from = points.findIndex(({ y }) => y >= reach)
  if (from < 0) return [...points]
  const end = points[from]!
  const after = points[from + 1] ?? end
  const start = { x: side ? mouth.right : mouth.left, y: 0 }
  const slope = after.y > end.y ? (after.x - end.x) / (after.y - end.y) : 0
  const lean = mouth.lean[side]
  const bow = Math.min(BOW, reach * 0.3)
  const pull = reach * 0.45
  const a = { x: start.x + lean * bow, y: bow }
  const b = { x: end.x - slope * pull, y: end.y - pull }
  const curve = Array.from({ length: 25 }, (_, i) => bezierAt([start, a, b, end], i / 24))
  return [{ x: start.x - lean * OVERLAP, y: -OVERLAP }, ...curve, ...points.slice(from + 1)]
}
function bezierAt([a, b, c, d]: readonly [Point, Point, Point, Point], u: number): Point {
  const v = 1 - u
  const on = (axis: 'x' | 'y') =>
    v ** 3 * a[axis] + 3 * v * v * u * b[axis] + 3 * v * u * u * c[axis] + u ** 3 * d[axis]
  return { x: round(on('x')), y: round(on('y')) }
}

/** Здесь не ставим деревья и сценки. */
export function mouthBoxes(vista: Vista): Box[] {
  const { mouth, x } = vista
  const h = mouthReach(vista) / STEPS
  return Array.from({ length: STEPS }, (_, i) => {
    const share = 1 - i / STEPS
    const left = x + (mouth.left - x) * share - 34
    const right = x + (mouth.right - x) * share + 34
    return { x: left, y: i * h, w: right - left, h }
  })
}
