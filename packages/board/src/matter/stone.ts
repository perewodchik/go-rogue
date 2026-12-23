// Камень это двояковыпуклая линза.
// В ней отражается окно с переплётом, у раковины видны линии, у сланца зерно.
import type { Color } from '@tropa/go'
import type { StoneLook, StoneMatter } from '../looks/stones.ts'
import { clamp, makeCanvas, mix, noise, type Rgb, smooth, toLight } from './math.ts'

/** Откуда светит окно. */
const LIGHT = { x: -0.5, y: -0.6, z: 0.625 }
const KEEP = 240
const cache = new Map<string, HTMLCanvasElement>()

/** variant меняет наклон линий и зерно, wood это цвет доски, который отражается снизу. */
export function stoneTexture(
  look: StoneLook,
  color: Color,
  radius: number,
  variant: number,
  wood = '#EDC27A',
): HTMLCanvasElement {
  const key = [look.id, color, radius, variant, wood].join()
  const known = cache.get(key)
  if (known) return known
  const size = radius * 2 + 4
  const canvas = makeCanvas(size, size)
  const pen = canvas.getContext('2d')!
  if (look.draw) {
    pen.translate(size / 2, size / 2)
    look.draw(pen, color, radius)
  } else {
    const env = toLight(wood)
    drawLens(pen, canvas.width, lens(look[color]!, radius, variant, env))
    const darkWood = env[0] * 0.3 + env[1] * 0.6 + env[2] * 0.1 < 0.2
    if (color === 'B' && darkWood) drawRim(pen, canvas.width / 2, radius)
  }
  if (cache.size > KEEP) cache.clear()
  cache.set(key, canvas)
  return canvas
}

type Lens = ReturnType<typeof lens>
function lens(matter: StoneMatter, radius: number, variant: number, env: Rgb) {
  const m = {
    gloss: 0.5,
    rough: 0.2,
    shell: 0,
    grain: 0,
    glow: 0,
    edgeLight: 0,
    line: matter.base,
    glowColor: matter.base,
    ...matter,
  }
  const angle = -0.55 + variant * 0.31 + (variant & 1) * Math.PI
  return {
    ...m,
    env,
    radius,
    baseLight: toLight(m.base),
    lineLight: toLight(m.line),
    glowLight: toLight(m.glowColor),
    cos: Math.cos(angle),
    sin: Math.sin(angle),
    blur: 0.03 + m.rough * 0.5,
    gap: 0.078 + (variant % 3) * 0.012,
    seed: variant * 17.3,
  }
}

function drawLens(pen: CanvasRenderingContext2D, size: number, stone: Lens): void {
  const image = pen.createImageData(size, size)
  const center = size / 2
  const { radius } = stone
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const px = (x + 0.5 - center) / radius
      const py = (y + 0.5 - center) / radius
      const far = Math.sqrt(px * px + py * py)
      if (far > 1 + 1 / radius) continue
      const at = (y * size + x) * 4
      image.data.set(shade(stone, px, py, far), at)
      image.data[at + 3] = clamp((1 - far) * radius + 0.5) * 255
    }
  pen.putImageData(image, 0, 0)
}

/** Цвет одной точки. px, py от -1 до 1, far расстояние от середины. */
function shade(stone: Lens, px: number, py: number, far: number): Rgb {
  const p = Math.min(far, 0.9995)
  const slope = 0.76 * p + 0.235 * p ** 7
  const nz = Math.sqrt(Math.max(0, 1 - slope * slope))
  const nx = far ? (px / far) * slope : 0
  const ny = far ? (py / far) * slope : 0
  const diffuse = Math.max(0, (nx * LIGHT.x + ny * LIGHT.y + nz * LIGHT.z + 0.32) / 1.32)
  const fresnel = (1 - nz) ** 3
  const side = Math.max(0, nx * 0.55 + ny * 0.75)
  const soft = Math.max(0, nx * -0.36 + ny * -0.44 + nz * 0.82) ** (3 + 26 * (1 - stone.rough))
  const body = bodyColor(stone, px, py, p, side)
  const ambient = 0.07 + 0.15 * (nz * 0.5 + 0.5)
  const through = stone.edgeLight * side * p * 0.3
  const mirror = fresnel * (0.1 + side * 0.5)
  const spark = windowMirror(stone, nx, ny, nz) * stone.gloss * (0.5 + fresnel) + soft * stone.gloss * 0.16
  const lit = (i: 0 | 1 | 2, warm: number, cool: number) =>
    Math.sqrt(
      clamp(
        body[i] * (diffuse * 0.93 * warm + ambient * cool + through) +
          stone.env[i] * mirror * 0.5 +
          spark * (1 - 0.4 * body[i]),
      ),
    ) * 255
  return [lit(0, 1.03, 0.98), lit(1, 1, 1), lit(2, 0.95, 1.07)]
}

/** Отражение окна с переплётом. */
function windowMirror({ rough, blur }: Lens, nx: number, ny: number, nz: number): number {
  const rz = 2 * nz * nz - 1
  if (rz <= 0.05) return 0
  const a = (2 * nz * nx) / rz + 0.92
  const b = (2 * nz * ny) / rz + 1.02
  const u = Math.abs(a * 0.97 + b * 0.22)
  const v = Math.abs(b * 0.97 - a * 0.22)
  const pane = (t: number, width: number) => smooth(width + blur, width - blur, t)
  const bar = (t: number) => smooth(0.05 + blur * 0.3, 0.02, t)
  return pane(u, 0.4) * pane(v, 0.46) * (1 - (1 - rough) * 0.55 * (bar(u) + bar(v)))
}

function bodyColor(stone: Lens, px: number, py: number, p: number, side: number): Rgb {
  const { radius, seed, shell, grain, glow } = stone
  let color = stone.baseLight
  const blend = (to: Rgb, t: number) => {
    color = [mix(color[0], to[0], t), mix(color[1], to[1], t), mix(color[2], to[2], t)]
  }
  if (shell) blend(stone.lineLight, shellLine(stone, px, py))
  if (grain) {
    const n =
      1 +
      (noise(px * radius * 0.55 + seed, py * radius * 0.55) - 0.5) * grain * 2 +
      (noise(px * 5 + seed, py * 9) - 0.5) * grain
    color = [color[0] * n, color[1] * n, color[2] * n]
  }
  if (glow) blend(stone.glowLight, glow * (0.25 + 0.75 * p * p) * (0.55 + 0.45 * side))
  return color
}

function shellLine({ cos, sin, gap, seed, shell }: Lens, px: number, py: number): number {
  const u = px * cos + py * sin
  const v = -px * sin + py * cos
  const t = u + 0.16 * v * v + 0.012 * noise(v * 4 + seed, u * 3)
  const wave = t / gap + 0.5 * noise(t * 5 + seed, 1.7)
  return (
    (0.5 + 0.5 * Math.cos(wave * 2 * Math.PI)) ** 5 *
    (0.35 + 0.65 * noise(t * 9 + seed, v * 0.8)) *
    shell *
    smooth(-1.05, 0.35, u) *
    0.5
  )
}

/** Светлый край, чтобы тёмный камень не тонул в тёмном дереве. */
function drawRim(pen: CanvasRenderingContext2D, center: number, radius: number): void {
  pen.strokeStyle = 'rgba(255,244,226,.34)'
  pen.lineWidth = Math.max(1, radius * 0.06)
  pen.beginPath()
  pen.arc(center, center, radius - pen.lineWidth * 0.6, 2.6, 5.4)
  pen.stroke()
}
