// Дорога и поляны веток: сначала толщина, потом полотно.
import { bezier } from '../layout/geometry.ts'
import type { PlacedBranch, RoadLayout } from '../layout/types.ts'
import { melt, outline, strip } from './contour.ts'
import type { Art } from './drawings/brush.ts'
import { drawPlanks, drawRim } from './mouth-trim.ts'
import { roadOutline, widthAt } from './road-band.ts'

/** id: имя заливки, у рисунка дорога может быть другого цвета. */
export function drawRoad(layout: RoadLayout, id: string): Art {
  const way = roadOutline(layout)
  const glades = layout.branches.map((branch) => gladeOutline(branch, layout)).join('')
  return (
    `<g><path d="${glades}" fill="var(--road2)" transform="translate(0 7)"/>` +
    `<path d="${way}" fill="var(--road2)" transform="translate(0 7)"/><path d="${glades}" fill="var(--road)"/>` +
    `<path d="${way}" fill="url(#road${id})"/>${drawRim(layout)}${drawPlanks(layout)}</g>`
  )
}

/** Поляна, тропинка к ней и кусок дороги, от которого она отходит: одно пятно без углов на стыках. */
function gladeOutline(branch: PlacedBranch, { road, sizes, frame, vista }: RoadLayout): string {
  const { from, near, side, x, y, wide } = branch
  const half = sizes.branch + (frame.phone ? 15 : 24)
  const soft = frame.phone ? 44 : 64
  const reach = 240
  const way = road
    .filter((point) => Math.abs(point.y - from.y) < reach)
    .map((point) => ({ ...point, half: widthAt(point.l, vista, sizes, frame) / 2 - 1 }))
  const glade = strip([
    { x: x - wide / 2 + half, y, half },
    { x: x + wide / 2 - half, y, half },
  ])
  const end = near + side * half
  const bend = (end - from.x) * 0.5
  const path = bezier([from.x, from.y], [from.x + bend, from.y], [end - bend, y], [end, y], 14)
  const lane = strip(path.map((point) => ({ ...point, half: half * 0.36 })))
  const top = Math.min(from.y, y) - 130
  const low = Math.max(from.y, y) + 130
  const left = Math.min(from.x - sizes.road, x - wide / 2) - 12
  const right = Math.max(from.x + sizes.road, x + wide / 2) + 12
  return outline(melt(melt(strip(way), lane, soft), glade, soft), {
    x: left,
    y: top,
    w: right - left,
    h: low - top,
  })
}
