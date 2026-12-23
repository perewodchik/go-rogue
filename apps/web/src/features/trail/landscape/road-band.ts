// Полотно дороги и воды: полоса вокруг линии, местами шире и уже.
import type { Frame, Sizes, Vista } from '../layout/frame.ts'
import { clamp, type Point, type RoadPoint } from '../layout/geometry.ts'
import type { RoadLayout } from '../layout/types.ts'
import { round } from './drawings/brush.ts'

/** Ширина дороги в точке: у рисунка она как на нём, дальше сужается до обычной. */
export function widthAt(l: number, vista: Vista, sizes: Sizes, frame: Frame): number {
  const u = clamp(l / (frame.phone ? 190 : 270), 0, 1)
  return vista.wide + (sizes.road - vista.wide) * u * u * (3 - 2 * u)
}

/** Контур полосы. shift двигает левый и правый край. */
export function band<P extends Point>(
  points: readonly P[],
  width: (point: P) => number,
  shift: (point: P, edge: 0 | 1) => number = () => 0,
): string {
  const left: string[] = []
  const right: string[] = []
  points.forEach((point, i) => {
    const before = points[Math.max(0, i - 1)]!
    const after = points[Math.min(points.length - 1, i + 1)]!
    const dx = after.x - before.x
    const dy = after.y - before.y
    const m = Math.hypot(dx, dy) || 1
    const h = width(point) / 2
    left.push(`${round(point.x - (dy / m) * h + shift(point, 0))} ${round(point.y + (dx / m) * h)}`)
    right.unshift(`${round(point.x + (dy / m) * h + shift(point, 1))} ${round(point.y - (dx / m) * h)}`)
  })
  return `M${left.join('L')}L${right.join('L')}Z`
}

/** Контур всей дороги. Под рисунком её края наклонены так же, как на нём. */
export function roadOutline({ road, vista, sizes, frame }: RoadLayout): string {
  const { lean } = vista
  const reach = frame.phone ? 56 : 96
  const first = road[0]!
  return band<RoadPoint>(
    [{ ...first, y: -4 }, { ...first, y: -2 }, ...road.slice(1)],
    ({ l }) => widthAt(l, vista, sizes, frame) + Math.sin(l * 0.013) * 3,
    ({ l }, edge) => {
      if (!lean) return 0
      const u = clamp(l / reach, 0, 1)
      return lean[edge] * reach * u * (1 - u) ** 2
    },
  )
}
