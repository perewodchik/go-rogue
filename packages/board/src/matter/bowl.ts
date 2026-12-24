import type { Color } from '@tropa/go'
import type { StoneLook } from '../looks/stones.ts'
import { grain } from './math.ts'
import { heap, INSIDE, lidful, type Lying, STONE } from './pile.ts'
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
/** Тёплая тень внутри дерева. */
const SHADE = '24,9,6'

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
  disc(pen, r * INSIDE, full ? '#2E130C' : '#6A3422', full ? '#4A2115' : '#9A5636')
  pen.save()
  pen.beginPath()
  pen.arc(0, 0, r * INSIDE, 0, 7)
  pen.clip()
  drawPile(pen, bowl, full ? heap(random) : lidful(captured, random))
  drawRimShadow(pen, r, full ? 0.6 : 0.5)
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

/** Слой за слоем: чем глубже камни, тем меньше до них доходит света. */
function drawPile(pen: Pen, bowl: Bowl, lying: Lying[]): void {
  const { r, color } = bowl
  const top = Math.max(...lying.map(({ layer }) => layer), 0)
  const deep = color === 'B' ? 0.2 : 0.11
  for (let layer = 0; layer <= top; layer++) {
    for (const stone of lying) if (stone.layer === layer) drawLying(pen, bowl, stone)
    if (layer === top) continue
    pen.fillStyle = `rgba(${SHADE},${deep * (top - layer)})`
    pen.fillRect(-r, -r, r * 2, r * 2)
  }
}
function drawLying(pen: Pen, bowl: Bowl, { x, y, squash, toward }: Lying): void {
  const { r, stones, color, wood, density, captured } = bowl
  const radius = r * (captured === undefined ? STONE.bowl : STONE.lid)
  const texture = stoneTexture(stones, color, Math.round(radius * density), pickOf(x, y), wood)
  const size = texture.width / density
  drawShadow(pen, { x: x * r, y: y * r, r: radius, lift: 0.12, tint: SHADE, alpha: 1 })
  pen.save()
  pen.translate(x * r, y * r)
  pen.rotate(toward)
  pen.scale(squash, 1)
  pen.rotate(-toward)
  pen.drawImage(texture, -size / 2, -size / 2, size, size)
  pen.restore()
}
/** Рисунок камня зависит от места, поэтому у лежащего он не меняется. */
const pickOf = (x: number, y: number) => Math.abs(Math.round(x * 97 + y * 61)) % 6

/** Борт со стороны окна закрывает свет: тень полумесяцем ложится на стенку и крайние камни. */
function drawRimShadow(pen: Pen, r: number, strength: number): void {
  const inside = r * INSIDE
  const fill = pen.createRadialGradient(r * 0.17, r * 0.2, inside * 0.68, r * 0.1, r * 0.12, inside * 1.16)
  fill.addColorStop(0, `rgba(${SHADE},0)`)
  fill.addColorStop(0.45, `rgba(${SHADE},${strength * 0.3})`)
  fill.addColorStop(1, `rgba(${SHADE},${strength})`)
  pen.fillStyle = fill
  pen.fillRect(-r, -r, r * 2, r * 2)
}
