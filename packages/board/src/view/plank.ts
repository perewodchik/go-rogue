// Тело доски: тень на столе, дерево, фаска.
import type { BoardLook } from '../looks/boards.ts'
import { drawCoords, drawLines } from './lines.ts'
import type { Frame } from './frame.ts'

export type Pen = CanvasRenderingContext2D

export function roundRect(pen: Pen, x: number, y: number, w: number, h: number, r: number): void {
  pen.beginPath()
  pen.roundRect(x, y, w, h, r)
}

/** Углы доски скруглены и сверху, и по высоте: торец повторяет край верхней плоскости. */
const radiusOf = ({ cell }: Frame) => Math.min(9, cell * 0.14)
/** Верх вместе с торцом. */
const outline = (pen: Pen, frame: Frame) =>
  roundRect(pen, frame.x, frame.y, frame.width, frame.height + frame.lip, radiusOf(frame))
/** Верхняя плоскость, на которой лежат камни. */
const face = (pen: Pen, frame: Frame) =>
  roundRect(pen, frame.x, frame.y, frame.width, frame.height, radiusOf(frame))

export function drawPlank(
  pen: Pen,
  frame: Frame,
  look: BoardLook,
  wood: HTMLCanvasElement,
  density: number,
): void {
  const { x, y, width, height, lip } = frame
  if (!frame.flat) {
    drawTableShadow(pen, frame, look, density)
    drawFront(pen, frame, look, wood)
  }
  pen.save()
  face(pen, frame)
  pen.clip()
  pen.drawImage(wood, x, y, width, height + lip)
  pen.save()
  pen.translate(1 / density, 1 / density)
  pen.globalAlpha = 0.2
  pen.fillStyle = '#fff'
  drawLines(pen, frame, density)
  pen.restore()
  pen.globalAlpha = 0.94
  pen.fillStyle = look.line
  drawLines(pen, frame, density)
  pen.globalAlpha = 1
  if (frame.coords) drawCoords(pen, frame)
  if (!frame.flat) drawBevel(pen, frame, look)
  pen.restore()
}

/** Доска лежит на столе: у самого края тень плотная, дальше мягкая и уходит от окна. */
function drawTableShadow(pen: Pen, frame: Frame, look: BoardLook, density: number): void {
  const layers = [
    { x: 0.003, y: 0.007, blur: 0.008, alpha: 0.5 },
    { x: 0.012, y: 0.02, blur: 0.03, alpha: 0.28 },
    { x: 0.024, y: 0.038, blur: 0.075, alpha: 0.22 },
  ]
  const scale = frame.width * density
  for (const layer of layers) {
    pen.save()
    pen.shadowColor = `rgba(24,14,34,${layer.alpha})`
    pen.shadowBlur = layer.blur * scale
    pen.shadowOffsetX = layer.x * scale
    pen.shadowOffsetY = layer.y * scale
    pen.fillStyle = look.side
    outline(pen, frame)
    pen.fill()
    pen.restore()
  }
}

/** Торец. Окно за доской слева, поэтому он темнее верха, книзу гаснет, а у углов уходит вбок. */
function drawFront(pen: Pen, frame: Frame, look: BoardLook, wood: HTMLCanvasElement): void {
  const { x, y, width, height, lip } = frame
  const edge = y + height
  const radius = radiusOf(frame)
  const seam = (wood.height * height) / (height + lip)
  pen.save()
  outline(pen, frame)
  pen.clip()
  pen.drawImage(
    wood,
    ...[0, seam, wood.width, wood.height - seam],
    ...[x, edge - radius, width, lip + radius],
  )
  const down = pen.createLinearGradient(0, edge - radius, 0, edge + lip)
  down.addColorStop(0, `rgba(${look.shade},.12)`)
  down.addColorStop(0.45, `rgba(${look.shade},.2)`)
  down.addColorStop(1, `rgba(${look.shade},.62)`)
  const turn = Math.min(0.2, (radius * 2.2) / width)
  const across = pen.createLinearGradient(x, 0, x + width, 0)
  across.addColorStop(0, `rgba(${look.shade},.34)`)
  across.addColorStop(turn * 0.5, `rgba(${look.shade},.06)`)
  across.addColorStop(turn, `rgba(${look.shade},0)`)
  across.addColorStop(1 - turn, `rgba(${look.shade},.08)`)
  across.addColorStop(1, `rgba(${look.shade},.6)`)
  for (const shade of [down, across]) {
    pen.fillStyle = shade
    pen.fillRect(x, edge - radius, width, lip + radius)
  }
  pen.restore()
}

/** Снятая фаска: ребро светлое сверху, слева и над торцом, справа оно уходит в тень. */
function drawBevel(pen: Pen, frame: Frame, look: BoardLook): void {
  const { x, y, width, height } = frame
  const edge = Math.max(1, width * 0.0016)
  const light = pen.createLinearGradient(x, y, x + width, y + height)
  light.addColorStop(0, 'rgba(255,250,235,.75)')
  light.addColorStop(0.5, 'rgba(255,250,235,.28)')
  light.addColorStop(1, 'rgba(255,250,235,.1)')
  pen.lineWidth = edge * 2
  pen.strokeStyle = light
  face(pen, frame)
  pen.stroke()
  const slope = edge * 3
  const front = pen.createLinearGradient(0, y + height - slope, 0, y + height)
  front.addColorStop(0, 'rgba(255,248,228,0)')
  front.addColorStop(0.6, 'rgba(255,248,228,.34)')
  front.addColorStop(1, 'rgba(255,248,228,.7)')
  pen.fillStyle = front
  pen.fillRect(x, y + height - slope, width, slope)
  const right = pen.createLinearGradient(x + width - slope, 0, x + width, 0)
  right.addColorStop(0, `rgba(${look.shade},0)`)
  right.addColorStop(1, `rgba(${look.shade},.3)`)
  pen.fillStyle = right
  pen.fillRect(x + width - slope, y, slope, height)
}
