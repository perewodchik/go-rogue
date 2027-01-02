import type { Color, Point } from '@tropa/go'
import type { BoardLook } from '../looks/boards.ts'
import { parseColor } from '../matter/math.ts'
import { spot } from '../matter/shadow.ts'
import type { Frame, Spot } from './frame.ts'

export type Mark =
  | { point: Point; kind: 'dot' | 'last' | 'ring' | 'good' | 'cross'; color?: string }
  | { point: Point; kind: 'text'; text: string; color?: string }
  /** Цветной кружок с подписью: виден на любом дереве. */
  | { point: Point; kind: 'badge'; text: string; color: string }
  /** Камень за краем картинки. */
  | { point: Point; kind: 'beyond'; stone: Color }

/** Цвета темы, которые нужны меткам. */
export interface Accent {
  accent: string
}
type Pen = CanvasRenderingContext2D
const DARK = '#20243a'

export interface MarkScene {
  pen: Pen
  frame: Frame
  board: BoardLook
  colors: Accent
  /** Середина того, на чём метка: камня, если он лежит, иначе пункта. */
  placeOf(point: Point): Spot
  /** Камень, который уже лёг на пункт. */
  stoneAt(point: Point): Color | undefined
  /** Камень на пункте, даже если ещё летит. */
  colorAt(point: Point): Color | undefined
}

function brightness(color: string): number {
  const [r, g, b] =
    color[0] === '#' ? parseColor(color) : (color.match(/[\d.]+/g) ?? [0, 0, 0]).map((v) => Number(v) / 255)
  return 0.3 * r! + 0.59 * g! + 0.11 * b!
}

/** Метка одного цвета с темой. Тёмно-синий на чёрном камне и тёмной доске не виден, там он светлее. */
function hue({ colors, board, colorAt }: MarkScene, point: Point): string {
  const under = colorAt(point)
  const isDark = under ? under === 'B' : brightness(board.face) < 0.45
  return isDark && brightness(colors.accent) < 0.3
    ? `color-mix(in srgb, ${colors.accent}, #fff 62%)`
    : colors.accent
}
function ink({ board, colorAt }: MarkScene, point: Point): string {
  const under = colorAt(point)
  return under === 'B' ? '#fff' : under ? DARK : board.line
}

function circle(pen: Pen, { x, y }: Spot, radius: number): void {
  pen.beginPath()
  pen.arc(x, y, radius, 0, 7)
}

export function drawLast(scene: MarkScene, point: Point, at = scene.placeOf(point)): void {
  const { pen, frame } = scene
  pen.strokeStyle = hue(scene, point)
  pen.lineWidth = Math.max(2, frame.cell * 0.06)
  circle(pen, at, at.r * 0.42)
  pen.stroke()
}

export function drawMark(scene: MarkScene, mark: Exclude<Mark, { kind: 'beyond' }>): void {
  const { pen, frame, stoneAt } = scene
  const taken = !!stoneAt(mark.point)
  const at = scene.placeOf(mark.point)
  pen.lineWidth = Math.max(2, frame.cell * 0.07)
  pen.strokeStyle = pen.fillStyle = mark.color || ink(scene, mark.point)
  if (mark.kind === 'text') drawText(scene, mark.text, at, taken)
  else if (mark.kind === 'badge') drawBadge(pen, mark.text, at)
  else if (mark.kind === 'dot') drawDot(scene, mark.point, at, taken)
  else if (mark.kind === 'last') drawLast(scene, mark.point, at)
  else if (mark.kind === 'ring') drawRing(scene, mark.point, at, taken)
  else if (mark.kind === 'good') drawGood(pen, at)
  else drawCross(pen, at, frame.cell)
}

function drawText({ pen, frame, board }: MarkScene, text: string, at: Spot, taken: boolean): void {
  if (!taken) {
    // Линии под буквой прячем.
    const face = parseColor(board.face)
      .map((v) => Math.round(v * 255))
      .join()
    const stops: [number, string][] = [
      [0, `rgba(${face},.96)`],
      [1, `rgba(${face},0)`],
    ]
    spot(pen, { x: at.x, y: at.y, inner: at.r * 0.5, outer: at.r * 0.9, stops })
    pen.fillStyle = board.line
  }
  pen.font = `800 ${frame.cell * (text.length > 1 ? 0.4 : 0.5)}px "M PLUS Rounded 1c", sans-serif`
  pen.textAlign = 'center'
  pen.textBaseline = 'middle'
  pen.fillText(text, at.x, at.y + frame.cell * 0.02)
}

function drawDot(scene: MarkScene, point: Point, at: Spot, taken: boolean): void {
  const { pen, frame, board } = scene
  circle(pen, at, at.r * (taken ? 0.26 : 0.22))
  if (!taken) {
    pen.fillStyle = board.face
    pen.strokeStyle = hue(scene, point)
    pen.lineWidth = Math.max(2.5, frame.cell * 0.06)
  }
  pen.fill()
  if (!taken) pen.stroke()
}

function drawRing(scene: MarkScene, point: Point, at: Spot, taken: boolean): void {
  const { pen, frame, colors } = scene
  // На камне тонкое кольцо, как в книгах: белое на чёрном, чёрное на белом. Внутри хватает места букве.
  if (taken) {
    pen.strokeStyle = ink(scene, point)
    pen.lineWidth = Math.max(1.5, frame.cell * 0.055)
    circle(pen, at, at.r * 0.76)
    return pen.stroke()
  }
  pen.strokeStyle = hue(scene, point)
  pen.lineWidth = Math.max(3, frame.cell * 0.08)
  circle(pen, at, at.r * 0.72)
  pen.globalAlpha = 0.2
  pen.fillStyle = colors.accent
  pen.fill()
  pen.globalAlpha = 1
  pen.stroke()
}

function drawBadge(pen: Pen, text: string, at: Spot): void {
  circle(pen, at, at.r * 0.92)
  pen.fill()
  pen.fillStyle = '#fff'
  pen.font = `800 ${at.r * (text.length > 3 ? 0.62 : text.length > 2 ? 0.76 : 0.95)}px Nunito, sans-serif`
  pen.textAlign = 'center'
  pen.textBaseline = 'middle'
  pen.fillText(text, at.x, at.y + at.r * 0.05)
}

function drawGood(pen: Pen, at: Spot): void {
  const { x, y, r } = at
  pen.fillStyle = '#1f9d6b'
  circle(pen, at, r * 0.5)
  pen.fill()
  pen.strokeStyle = '#fff'
  pen.lineJoin = pen.lineCap = 'round'
  pen.beginPath()
  pen.moveTo(x - r * 0.22, y)
  pen.lineTo(x - r * 0.05, y + r * 0.18)
  pen.lineTo(x + r * 0.24, y - r * 0.18)
  pen.stroke()
}

function drawCross(pen: Pen, { x, y, r }: Spot, cell: number): void {
  const arm = r * 0.34
  pen.lineCap = 'round'
  for (const [color, width] of [
    ['rgba(255,255,255,.75)', 0.17],
    ['#d8344f', 0.1],
  ] as const) {
    pen.strokeStyle = color
    pen.lineWidth = Math.max(3, cell * width)
    pen.beginPath()
    pen.moveTo(x - arm, y - arm)
    pen.lineTo(x + arm, y + arm)
    pen.moveTo(x + arm, y - arm)
    pen.lineTo(x - arm, y + arm)
    pen.stroke()
  }
}
