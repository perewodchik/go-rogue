// Поляны веток, какими их рисовал прототип: в приложении они слиты с дорогой одной линией, замечание 34.
import type { PlacedBranch, RoadLayout } from '../../apps/web/src/features/trail/layout/types.ts'
import { type Art, round } from '../../apps/web/src/features/trail/landscape/drawings/brush.ts'
import { roadOutline } from '../../apps/web/src/features/trail/landscape/road-band.ts'

/** id: имя заливки, если у рисунка дорога другого цвета. */
export function drawRoad(layout: RoadLayout, id: string): Art {
  const way = roadOutline(layout)
  return (
    `<g>${glades(layout, 'road2', 7)}<path d="${way}" fill="var(--road2)" transform="translate(0 7)"/>` +
    `${glades(layout, 'road', 0)}<path d="${way}" fill="${layout.vista.mouth ? `url(#road${id})` : 'var(--road)'}"/></g>`
  )
}
function glades({ branches, sizes, frame }: RoadLayout, color: 'road' | 'road2', dy: number): Art {
  const height = sizes.branch + (frame.phone ? 15 : 24)
  const move = `transform="translate(0 ${dy})"`
  const wide = frame.phone ? 26 : 38
  return branches
    .map(
      (branch) =>
        `<path d="${pathTo(branch)}" ${move} fill="none" stroke="var(--${color})" stroke-width="${wide}"/>` +
        `<path d="${gladeOutline(branch, height)}" ${move} fill="var(--${color})"/>`,
    )
    .join('')
}
/** Тропинка от шага к поляне. */
function pathTo({ from, near, side, y }: PlacedBranch): string {
  const bend = `${round(from.x + side * (from.r + 34))} ${from.y} ${round(near - side * 24)} ${y}`
  return `M${from.x} ${from.y}C${bend} ${round(near + side * 34)} ${y}`
}
/** Неровное пятно поляны. h: половина высоты. */
function gladeOutline({ x: middle, y, wide: w }: PlacedBranch, h: number): string {
  const x = middle - w / 2
  const curve = (...points: [x: number, y: number][]) =>
    `C${points.map(([px, py]) => `${round(px)} ${round(py)}`).join(' ')}`
  return (
    `M${round(x + h)} ${round(y - h)}` +
    curve([x + w * 0.4, y - h - 7], [x + w * 0.7, y - h + 5], [x + w - h, y - h]) +
    curve([x + w + h * 0.3, y - h * 0.9], [x + w + h * 0.24, y + h * 0.8], [x + w - h, y + h]) +
    curve([x + w * 0.66, y + h + 7], [x + w * 0.36, y + h - 5], [x + h, y + h]) +
    `${curve([x - h * 0.3, y + h * 0.86], [x - h * 0.26, y - h * 0.86], [x + h, y - h])}Z`
  )
}
