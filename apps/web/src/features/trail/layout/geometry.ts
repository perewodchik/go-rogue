// Точки, прямоугольники и кривые дороги. Координаты: x от середины дороги, y от верха раздела под рисунком.
export interface Point {
  x: number
  y: number
}
/** Точка дороги и сколько до неё идти от начала. */
export interface RoadPoint extends Point {
  l: number
}
/** Точка и куда в ней смотрит дорога. */
export interface Heading extends Point {
  tx: number
  ty: number
}
export interface Box {
  x: number
  y: number
  w: number
  h: number
}
type Pair = readonly [x: number, y: number]

export const clamp = (value: number, low: number, high: number): number =>
  Math.max(low, Math.min(high, value))
/** Площадь, на которой два прямоугольника накрывают друг друга. */
export const cross = (a: Box, b: Box): number =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y))
/** Место под круглый камень: снизу немного больше, там его толщина. */
export const around = (x: number, y: number, r: number): Box => ({
  x: x - r,
  y: y - r,
  w: 2 * r,
  h: 2 * r + 8,
})
export const grow = (box: Box, by: number): Box => ({
  x: box.x - by,
  y: box.y - by,
  w: box.w + 2 * by,
  h: box.h + 2 * by,
})
/** Только те, кто рядом по высоте: остальные мешать не могут. */
export const near = <T extends Box>(list: readonly T[], y: number, reach: number): T[] =>
  list.filter((box) => box.y < y + reach && box.y + box.h > y - reach)

/** Кривая Безье по точкам. */
export function bezier(a: Pair, b: Pair, c: Pair, d: Pair, count = 40): Point[] {
  return Array.from({ length: count + 1 }, (_, i) => {
    const u = i / count
    const v = 1 - u
    const on = (axis: 0 | 1) =>
      v ** 3 * a[axis] + 3 * v * v * u * b[axis] + 3 * v * u * u * c[axis] + u ** 3 * d[axis]
    return { x: on(0), y: on(1) }
  })
}
/** Плавный перегон от одного края к другому. */
export function sweep(x: number, y: number, toX: number, height: number, count = 48): Point[] {
  return Array.from({ length: count + 1 }, (_, i) => ({
    x: x + ((toX - x) * (1 - Math.cos((Math.PI * i) / count))) / 2,
    y: y + (height * i) / count,
  }))
}
/** Считает, сколько идти до каждой точки. */
export function withLength(points: readonly Point[]): RoadPoint[] {
  let l = 0
  return points.map(({ x, y }, i) => {
    const before = points[i - 1]
    if (before) l += Math.hypot(x - before.x, y - before.y)
    return { x, y, l }
  })
}
/** Где окажешься, пройдя столько по дороге. */
export function walk(road: readonly RoadPoint[], l: number): Heading {
  let i = road.findIndex((point) => point.l >= l)
  if (i < 1) i = i < 0 ? road.length - 1 : 1
  const a = road[i - 1]!
  const b = road[i]!
  const k = clamp((l - a.l) / (b.l - a.l || 1), 0, 1)
  const dx = b.x - a.x
  const dy = b.y - a.y
  const length = Math.hypot(dx, dy) || 1
  return { x: a.x + dx * k, y: a.y + dy * k, tx: dx / length, ty: dy / length }
}
