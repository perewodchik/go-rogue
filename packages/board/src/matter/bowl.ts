import type { Color } from '@tropa/go'
import type { StoneLook } from '../looks/stones.ts'
import { grain } from './math.ts'
import { drawShadow, spot } from './shadow.ts'
import { stoneTexture } from './stone.ts'

type Pen = CanvasRenderingContext2D
export interface Bowl {
  x: number
  y: number
  r: number
  stones: StoneLook
  color: Color
  wood: string
  density: number
  /** Сколько снятых камней лежит в крышке. Без числа это полная чаша. */
  captured?: number
}
const MOST_IN_LID = 19

/** Чаша с камнями или крышка для снятых. */
export function drawBowl(pen: Pen, bowl: Bowl): void {
  const { x, y, r, color, captured } = bowl
  const full = captured === undefined
  const random = (i: number) => grain(i * 7919 + (color === 'B' ? 11 : 977))
  pen.save()
  pen.translate(x, y)
  const shade: [number, string][] = [
    [0, 'rgba(24,14,30,.42)'],
    [1, 'rgba(24,14,30,0)'],
  ]
  spot(pen, { x: r * 0.16, y: r * 0.16 * 1.4, inner: r * 0.8, outer: r * 1.16, stops: shade })
  disc(pen, r, '#B4663F', '#5E2C1C')
  drawGrain(pen, r, random)
  disc(pen, r * 0.86, '#D08A5C', '#8A4A2E')
  disc(pen, r * 0.81, full ? '#2E130C' : '#6A3422', full ? '#4A2115' : '#9A5636')
  pen.save()
  pen.beginPath()
  pen.arc(0, 0, r * 0.81, 0, 7)
  pen.clip()
  drawPile(pen, bowl, full ? heap(r, random) : lidful(r, captured))
  if (full) darken(pen, r)
  pen.restore()
  pen.strokeStyle = 'rgba(255,226,196,.55)'
  pen.lineWidth = Math.max(1, r * 0.022)
  pen.beginPath()
  pen.arc(0, 0, r * 0.925, 3.4, 5)
  pen.stroke()
  pen.restore()
}

function disc(pen: Pen, r: number, light: string, dark: string): void {
  const fill = pen.createLinearGradient(-r * 0.7, -r * 0.7, r * 0.7, r * 0.7)
  fill.addColorStop(0, light)
  fill.addColorStop(1, dark)
  pen.fillStyle = fill
  pen.beginPath()
  pen.arc(0, 0, r, 0, 7)
  pen.fill()
}

function drawGrain(pen: Pen, r: number, random: (i: number) => number): void {
  pen.save()
  pen.beginPath()
  pen.arc(0, 0, r, 0, 7)
  pen.clip()
  pen.strokeStyle = '#3E1A10'
  for (let i = 0; i < 9; i++) {
    pen.globalAlpha = 0.1 + random(i) * 0.1
    pen.lineWidth = r * 0.014
    pen.beginPath()
    pen.ellipse(r * 0.1, -r * 0.2, r * (0.2 + i * 0.12), r * (0.3 + i * 0.13), 0.5, 0, 7)
    pen.stroke()
  }
  pen.restore()
}

type Place = [x: number, y: number]
function heap(r: number, random: (i: number) => number): Place[] {
  const jitter = r * 0.25 * 0.5
  return Array.from({ length: 30 }, (_, i) => {
    const angle = i * 2.4
    const far = Math.sqrt(i / 30) * r * 0.72
    return [
      Math.cos(angle) * far + (random(i) - 0.5) * jitter,
      Math.sin(angle) * far + (random(i + 50) - 0.5) * jitter,
    ]
  })
}
function lidful(r: number, count: number): Place[] {
  return Array.from({ length: Math.min(count, MOST_IN_LID) }, (_, i) => {
    const angle = i * 2.4 + 0.6
    const far = i ? Math.sqrt(i / MOST_IN_LID) * r * 0.66 : 0
    return [Math.cos(angle) * far, Math.sin(angle) * far]
  })
}

function drawPile(pen: Pen, { r, stones, color, wood, density }: Bowl, places: Place[]): void {
  const radius = r * 0.25
  places.forEach(([x, y], i) => {
    drawShadow(pen, { x, y, r: radius, tint: '20,6,2', alpha: 0.9 })
    const stone = stoneTexture(stones, color, Math.round(radius * density), i % 5, wood)
    const size = stone.width / density
    pen.drawImage(stone, x - size / 2, y - size / 2, size, size)
  })
}

/** Стенки чаши закрывают свет. */
function darken(pen: Pen, r: number): void {
  const fill = pen.createRadialGradient(r * 0.1, r * 0.14, r * 0.45, 0, 0, r * 0.82)
  fill.addColorStop(0, 'rgba(20,6,2,0)')
  fill.addColorStop(1, 'rgba(20,6,2,.36)')
  pen.fillStyle = fill
  pen.fillRect(-r, -r, r * 2, r * 2)
}
