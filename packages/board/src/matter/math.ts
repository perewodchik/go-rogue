/** Красный, зелёный, синий от 0 до 1. */
export type Rgb = [number, number, number]

export const clamp = (x: number, low = 0, high = 1): number => (x < low ? low : x > high ? high : x)
export const mix = (a: number, b: number, t: number): number => a + (b - a) * t
/** Плавный переход от 0 к 1 между from и to. */
export function smooth(from: number, to: number, x: number): number {
  const t = clamp((x - from) / (to - from))
  return t * t * (3 - 2 * t)
}

export const parseColor = (hex: string): Rgb =>
  [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255) as Rgb
/** Цвет, в котором свет складывается: обратно ведёт корень. */
export const toLight = (hex: string): Rgb => parseColor(hex).map((v) => v * v) as Rgb

/** Случайные числа, одинаковые при каждом запуске: доска не меняет рисунок. */
const GRAIN = new Float32Array(65536)
let seed = 90721
for (let i = 0; i < GRAIN.length; i++) {
  seed = (seed * 16807) % 2147483647
  GRAIN[i] = seed / 2147483647
}
export const grain = (i: number): number => GRAIN[i & 65535]!

/** Гладкий шум от 0 до 1. */
export function noise(x: number, y: number): number {
  const left = Math.floor(x)
  const top = Math.floor(y)
  let u = x - left
  let v = y - top
  u = u * u * (3 - 2 * u)
  v = v * v * (3 - 2 * v)
  const i = left * 1619 + top * 31337
  const p = GRAIN[i & 65535]!
  const q = GRAIN[(i + 1619) & 65535]!
  const r = GRAIN[(i + 31337) & 65535]!
  const s = GRAIN[(i + 32956) & 65535]!
  return p + (q - p) * u + (r - p + (p - q - r + s) * u) * v
}

export function makeCanvas(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, width | 0)
  canvas.height = Math.max(1, height | 0)
  return canvas
}
