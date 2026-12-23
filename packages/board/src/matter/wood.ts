// Дерево и лак считаются по точкам, без картинок. Свет один на всё приложение: окно слева сверху.
import type { BoardLook, Wood } from '../looks/boards.ts'
import { clamp, grain, makeCanvas, mix, noise, type Rgb, smooth, toLight } from './math.ts'

export interface Plank {
  width: number
  height: number
  /** Высота торца под доской: те же кольца, но поперёк, поэтому рисунок переходит через ребро. */
  lip: number
  cell: number
  /** Точек экрана на точку страницы. */
  density?: number
}
interface Cut extends Required<Omit<Wood, 'dark'>> {
  lacquer: boolean
  /** Точек холста на клетку, наоборот. */
  unit: number
  heart: number
  w: number
  h: number
  /** С какой строки начинается торец. */
  edge: number
}
/** Свойства, которые вдоль доски меняются медленно: их считают раз в три строки. */
interface Slow {
  rings: Float32Array
  tone: Float32Array
  light: Float32Array
}

const cache = new Map<string, HTMLCanvasElement>()
const KEEP = 14
const LARGEST = 1500

export function woodTexture(look: BoardLook, plank: Plank): HTMLCanvasElement {
  const { width, height, lip, cell, density = 1 } = plank
  const k = Math.min(density, LARGEST / Math.max(width, height + lip))
  const key = [look.id, width | 0, height | 0, lip | 0, cell.toFixed(1), k.toFixed(2)].join()
  const known = cache.get(key)
  if (known) return known
  const w = Math.round(width * k)
  const h = Math.round((height + lip) * k)
  const defaults = { rings: 5, late: 0.5, fiber: 0.5, tone: 0.5, shine: 0.5, cut: 'edge' as const }
  const cut: Cut = {
    ...defaults,
    ...look.wood,
    lacquer: !look.wood,
    unit: 1 / (k * cell),
    heart: (width / cell) * 0.42,
    edge: Math.round(height * k),
    w,
    h,
  }
  const canvas = makeCanvas(w, h)
  const pen = canvas.getContext('2d')!
  const image = pen.createImageData(w, h)
  paint(image.data, look, cut)
  pen.putImageData(image, 0, 0)
  if (cache.size > KEEP) cache.delete(cache.keys().next().value!)
  cache.set(key, canvas)
  return canvas
}

function paint(data: Uint8ClampedArray, look: BoardLook, cut: Cut): void {
  const { w, h, edge } = cut
  const face = toLight(look.face)
  const dark = toLight(look.wood?.dark || look.side)
  const side = toLight(look.side)
  const slow: Slow = { rings: new Float32Array(w), tone: new Float32Array(w), light: new Float32Array(w) }
  for (let y = 0; y < h; y++) {
    const end = y >= edge
    const depth = end ? (y - edge) / Math.max(1, h - edge) : 0
    if (y % 3 === 0 || y === edge) slowRow(slow, cut, y, end, depth)
    for (let x = 0; x < w; x++) {
      const vein = cut.lacquer ? 0 : clamp(veinAt(slow, cut, x, y, end), -0.12, 1)
      const light = end
        ? mix(0.97, 0.6, depth) * (1 - (0.12 * x) / w)
        : slow.light[x]! + (cut.lacquer ? windowGlare(x / w, y / h) : 0)
      put(data, (y * w + x) * 4, end ? side : face, dark, end ? 0.75 : 1, vein, light)
    }
  }
}

function put(
  data: Uint8ClampedArray,
  at: number,
  from: Rgb,
  to: Rgb,
  shade: number,
  vein: number,
  light: number,
): void {
  for (let i = 0; i < 3; i++)
    data[at + i] = Math.sqrt(clamp(mix(from[i]!, to[i]! * shade, vein) * light)) * 255
  data[at + 3] = 255
}

function slowRow(slow: Slow, cut: Cut, y: number, end: boolean, depth: number): void {
  const { w, h, unit, edge, heart, rings, tone, shine, lacquer } = cut
  const flat = cut.cut === 'flat'
  const v = end ? edge * unit + depth * 0.22 : y * unit
  for (let x = 0; x < w; x++) {
    const u = x * unit
    let q = u + 0.5 * noise(u * 0.3 + 7, v * 0.055) + 0.07 * noise(u * 1.7, v * 0.3 + 40)
    if (flat) {
      const s = q - heart - 0.5 * noise(3, v * 0.12)
      const l = 1.1 + v * 0.16
      q = Math.sqrt(s * s * 1.5 + l * l) * 1.9
    }
    if (end) q += depth * depth * 0.16 * (flat ? -1 : 1)
    slow.rings[x] = q * rings + 1.9 * noise(q * 0.9, 3.3) + 0.5 * noise(q * 4, 8.1)
    slow.tone[x] =
      (noise(u * 0.45 + 9, v * 0.07) - 0.42) * tone * 0.5 +
      (noise(u * 2.6, v * 0.16 + 60) - 0.5) * tone * 0.22
    const dx = x / w
    const dy = y / h
    const silk =
      end || lacquer
        ? 1
        : 1 +
          (noise(u * 0.55 + v * 0.3, v * 0.8 + 11) - 0.5) * 0.11 * shine +
          (noise(u * 1.6 - v * 0.5, v * 1.9 + 5) - 0.5) * 0.05 * shine
    slow.light[x] =
      silk * (1.08 - 0.1 * dx - 0.14 * dy) + 0.08 * Math.exp(-((dx - 0.26) ** 2 * 7 + (dy - 0.16) ** 2 * 12))
  }
}

/** Насколько точка темнее светлого дерева: кольцо, пятно, волокно. */
function veinAt(slow: Slow, cut: Cut, x: number, y: number, end: boolean): number {
  const { unit, late, fiber } = cut
  const u = x * unit
  const v = y * unit
  const ring = slow.rings[x]!
  const number = Math.floor(ring)
  const f = ring - number
  const strength = grain(number * 7919)
  const fine = noise(u * 46, end ? v * 40 : v * 1.1) - 0.5
  const hair = noise(u * 120 + 31, end ? v * 110 : v * 3.4) - 0.5
  const line = (f < 0.9 ? f * f * f * 1.37 : (1 - f) * 10) * (0.2 + strength * strength * 1.1) * late
  const vein = line + slow.tone[x]! + fine * fiber * 0.3 + hair * fiber * 0.2
  return !end && hair > 0.3 ? vein + (hair - 0.3) * fiber * 1.5 : vein
}

/** Две полосы света на лаке. */
function windowGlare(x: number, y: number): number {
  const q = (x + y * 0.55 - 0.42) * 5
  return (
    (smooth(-1, -0.82, q) - smooth(0.5, 0.9, q)) * 0.05 +
    (smooth(1.02, 1.12, q) - smooth(1.4, 1.62, q)) * 0.035
  )
}
