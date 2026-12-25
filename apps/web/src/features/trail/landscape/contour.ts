// Общий контур нескольких фигур: стыки между ними скругляются сами, как у слившихся капель.
import type { Point } from '../layout/geometry.ts'
import { round } from './drawings/brush.ts'

/** Расстояние от точки до края фигуры. Внутри меньше нуля. */
export type Shape = (x: number, y: number) => number
export interface Bounds {
  x: number
  y: number
  w: number
  h: number
}

/** Шаг сетки, по которой ищем край. */
const CELL = 6

/** Две фигуры вместе. soft: на каком расстоянии друг от друга они начинают сливаться. */
export const melt =
  (one: Shape, other: Shape, soft: number): Shape =>
  (x, y) => {
    const [a, b] = [one(x, y), other(x, y)]
    const near = Math.max(soft - Math.abs(a - b), 0) / soft
    return Math.min(a, b) - (near * near * soft) / 4
  }

/** Полоса вокруг ломаной. half: половина ширины в каждой точке. */
export function strip(line: readonly (Point & { half: number })[]): Shape {
  return (x, y) => {
    let best = Infinity
    for (let i = 1; i < line.length; i++) {
      const [a, b] = [line[i - 1]!, line[i]!]
      const [dx, dy] = [b.x - a.x, b.y - a.y]
      const u = Math.min(1, Math.max(0, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1)))
      const gap = Math.hypot(x - a.x - dx * u, y - a.y - dy * u) - a.half - (b.half - a.half) * u
      if (gap < best) best = gap
    }
    return best
  }
}

/** Контур фигуры внутри рамки, гладкой линией. */
export function outline(shape: Shape, { x, y, w, h }: Bounds): string {
  const [columns, rows] = [Math.ceil(w / CELL), Math.ceil(h / CELL)]
  const values = Array.from({ length: rows + 1 }, (_, j) =>
    Array.from({ length: columns + 1 }, (_, i) =>
      // За рамкой пусто: контур всегда замкнут.
      i && j && i < columns && j < rows ? shape(x + i * CELL, y + j * CELL) : CELL,
    ),
  )
  const next = new Map<string, { to: string; at: Point }>()
  for (let j = 0; j < rows; j++) for (let i = 0; i < columns; i++) crossCell(values, i, j, next)
  let path = ''
  while (next.size) {
    const loop: Point[] = []
    let key = next.keys().next().value
    while (key !== undefined && next.has(key)) {
      const { to, at } = next.get(key)!
      next.delete(key)
      loop.push({ x: x + at.x * CELL, y: y + at.y * CELL })
      key = to
    }
    path += smooth(loop)
  }
  return path
}

/** Где край пересекает клетку. Внутренняя сторона всегда по одну руку, поэтому отрезки сходятся в кольцо. */
function crossCell(
  values: number[][],
  i: number,
  j: number,
  next: Map<string, { to: string; at: Point }>,
): void {
  const corners = [
    [i, j],
    [i + 1, j],
    [i + 1, j + 1],
    [i, j + 1],
  ] as const
  const depth = corners.map(([cx, cy]) => values[cy]![cx]!)
  const cuts = corners.flatMap(([ax, ay], n) => {
    const m = (n + 1) % 4
    const [bx, by] = corners[m]!
    const [a, b] = [depth[n]!, depth[m]!]
    if (a < 0 === b < 0) return []
    const u = a / (a - b)
    const key = `${Math.min(ax, bx)} ${Math.min(ay, by)} ${ay === by}`
    return [{ key, at: { x: ax + (bx - ax) * u, y: ay + (by - ay) * u }, isOut: a < 0 }]
  })
  for (const [n, cut] of cuts.entries())
    if (cut.isOut) next.set(cut.key, { to: cuts[(n + 1) % cuts.length]!.key, at: cut.at })
}

/** Через середины отрезков: углов у линии нет. */
function smooth(loop: Point[]): string {
  const middle = (i: number) => {
    const [a, b] = [loop[i % loop.length]!, loop[(i + 1) % loop.length]!]
    return `${round((a.x + b.x) / 2)} ${round((a.y + b.y) / 2)}`
  }
  const turns = loop.map((_, i) => {
    const { x, y } = loop[(i + 1) % loop.length]!
    return `Q${round(x)} ${round(y)} ${middle(i + 1)}`
  })
  return `M${middle(0)}${turns.join('')}Z`
}
