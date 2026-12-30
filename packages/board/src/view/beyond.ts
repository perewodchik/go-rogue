// Камни за краем видимой части: у среза доски стоит камешек со стрелкой в их сторону.
import { type Color, coordsOf, type Point } from '@tropa/go'
import type { View } from './crop.ts'
import type { Frame } from './frame.ts'

export interface Beyond {
  point: Point
  stone: Color
}

/** Куда смотреть от среза. Нет: камень виден или стоит наискосок, и линии к нему от картинки не ведут. */
function wayTo({ x0, y0, x1, y1 }: View, point: Point): [dx: number, dy: number] | null {
  const [x, y] = coordsOf(point)
  const [dx, dy] = [Number(x > x1) - Number(x < x0), Number(y > y1) - Number(y < y0)]
  return !dx === !dy ? null : [dx, dy]
}

/** Камни, к которым ведут линии картинки. На одной линии важен ближний. */
export function beyond(view: View, black: readonly Point[], white: readonly Point[]): Beyond[] {
  const near = new Map<string, Beyond & { far: number }>()
  const all = [
    ...black.map((point): Beyond => ({ point, stone: 'B' })),
    ...white.map((point): Beyond => ({ point, stone: 'W' })),
  ]
  for (const own of all) {
    const way = wayTo(view, own.point)
    if (!way) continue
    const [x, y] = coordsOf(own.point)
    const line = `${way.join()} ${way[0] ? y : x}`
    const far = way[0] ? Math.max(view.x0 - x, x - view.x1) : Math.max(view.y0 - y, y - view.y1)
    if (far < (near.get(line)?.far ?? Infinity)) near.set(line, { ...own, far })
  }
  return [...near.values()].map(({ point, stone }) => ({ point, stone }))
}

export function drawBeyond(pen: CanvasRenderingContext2D, frame: Frame, { point, stone }: Beyond): void {
  const way = wayTo(frame.view, point)
  if (!way) return
  const [dx, dy] = way
  const { view, cell, margin } = frame
  const [px, py] = coordsOf(point)
  const column = dx ? (dx > 0 ? view.x1 : view.x0) + dx * 0.56 : px
  const row = dy ? (dy > 0 ? view.y1 : view.y0) + dy * 0.56 : py
  const x = frame.x + margin + (column - view.x0) * cell
  const y = frame.y + margin + (row - view.y0) * cell
  const isBlack = stone === 'B'
  pen.beginPath()
  pen.arc(x, y, cell * 0.4, 0, 7)
  pen.fillStyle = isBlack ? '#20243a' : '#fffdf8'
  pen.fill()
  pen.lineWidth = Math.max(1, cell * 0.04)
  pen.strokeStyle = isBlack ? 'rgba(255,255,255,.35)' : 'rgba(32,36,58,.45)'
  pen.stroke()
  // Стрелка: древко и два уса, поперёк хода они расходятся.
  const arm = cell * 0.2
  const at = (along: number, side: number): [number, number] => [
    x + (dx * along + dy * side) * arm,
    y + (dy * along + dx * side) * arm,
  ]
  pen.lineCap = pen.lineJoin = 'round'
  pen.lineWidth = Math.max(1.6, cell * 0.08)
  pen.strokeStyle = isBlack ? '#fff' : '#20243a'
  pen.beginPath()
  pen.moveTo(...at(-1, 0))
  pen.lineTo(...at(1, 0))
  pen.moveTo(...at(0.1, -0.9))
  pen.lineTo(...at(1, 0))
  pen.lineTo(...at(0.1, 0.9))
  pen.stroke()
}
