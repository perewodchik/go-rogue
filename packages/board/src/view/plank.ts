// Тело доски: тень на столе, дерево, фаска.
import type { BoardLook } from '../looks/boards.ts'
import { drawCoords, drawLines } from './lines.ts'
import type { Frame } from './frame.ts'

export type Pen = CanvasRenderingContext2D

export function roundRect(pen: Pen, x: number, y: number, w: number, h: number, r: number): void {
  pen.beginPath()
  pen.roundRect(x, y, w, h, r)
}

const outline = (pen: Pen, frame: Frame) =>
  roundRect(pen, frame.x, frame.y, frame.width, frame.height + frame.lip, Math.min(9, frame.cell * 0.14))

export function drawPlank(
  pen: Pen,
  frame: Frame,
  look: BoardLook,
  wood: HTMLCanvasElement,
  density: number,
): void {
  const { x, y, width, height, lip } = frame
  if (!frame.flat) drawTableShadow(pen, frame, look, density)
  pen.save()
  outline(pen, frame)
  pen.clip()
  pen.drawImage(wood, x, y, width, height + lip)
  pen.beginPath()
  pen.rect(x, y, width, height)
  pen.clip()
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
  pen.restore()
  if (!frame.flat) drawBevel(pen, frame)
}

function drawTableShadow(pen: Pen, frame: Frame, look: BoardLook, density: number): void {
  const layers = [
    { x: 0.004, y: 0.006, blur: 0.01, alpha: 0.34 },
    { x: 0.012, y: 0.02, blur: 0.03, alpha: 0.24 },
    { x: 0.02, y: 0.034, blur: 0.07, alpha: 0.2 },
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

/** Снятая фаска: светлое ребро сверху и слева, тень под передним ребром. */
function drawBevel(pen: Pen, frame: Frame): void {
  const { x, y, width, height, lip } = frame
  const edge = Math.max(1, width * 0.0016)
  pen.save()
  outline(pen, frame)
  pen.clip()
  pen.lineWidth = edge * 2
  const light = pen.createLinearGradient(x, y, x + width, y + height)
  light.addColorStop(0, 'rgba(255,250,235,.75)')
  light.addColorStop(0.5, 'rgba(255,250,235,.28)')
  light.addColorStop(1, 'rgba(255,250,235,.1)')
  pen.strokeStyle = light
  outline(pen, frame)
  pen.stroke()
  pen.fillStyle = 'rgba(255,248,228,.55)'
  pen.fillRect(x, y + height - edge, width, edge)
  const under = pen.createLinearGradient(0, y + height, 0, y + height + lip)
  under.addColorStop(0, 'rgba(30,12,4,.3)')
  under.addColorStop(0.25, 'rgba(30,12,4,.04)')
  under.addColorStop(1, 'rgba(30,12,4,.22)')
  pen.fillStyle = under
  pen.fillRect(x, y + height, width, lip)
  pen.restore()
}
