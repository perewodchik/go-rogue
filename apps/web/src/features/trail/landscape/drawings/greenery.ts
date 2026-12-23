// Зелень: кусты, деревья, трава, цветы.
import { type Art, circle, each, fill, place, round, shade, stroke } from './brush.ts'

/** Облако листвы: ровный низ, сверху бугры. full: бугры со всех сторон, это крона. */
export const cloud = (
  cx: number,
  by: number,
  w: number,
  h: number,
  f: string,
  seed = 0,
  full = false,
): Art => {
  const k = Math.max(4, Math.round(w / 38))
  const pts: [number, number][] = []
  const j = (i: number) => 1 + Math.sin(seed * 7.3 + i * 2.4) * 0.06
  for (let i = 0; i <= k; i++) {
    const a = Math.PI * (1 - i / k)
    pts.push([cx + ((Math.cos(a) * w) / 2) * j(i), by - Math.sin(a) * h * j(i + 3)])
  }
  if (full)
    for (let i = 1; i < k; i++) {
      const a = (-Math.PI * i) / k
      pts.push([cx + ((Math.cos(a) * w) / 2) * 0.94, by - Math.sin(a) * h * 0.5])
    }
  if (full) pts.push(pts[0]!)
  let d = `M${round(pts[0]![0])} ${round(pts[0]![1])}`
  for (let i = 1; i < pts.length; i++) {
    const [fromX, fromY] = pts[i - 1]!
    const [x, y] = pts[i]!
    const r = round(Math.hypot(x - fromX, y - fromY) * 0.57)
    d += `A${r} ${r} 0 0 1 ${round(x)} ${round(y)}`
  }
  return fill(d + 'Z', f)
}
export const GREEN = {
  dark: '#78A473',
  middle: '#8DB77F',
  light: '#A9CA90',
  trunk: '#7A5B47',
  bark: '#604536',
}
export const bush = (w: number, seed = 1, green = GREEN): Art =>
  cloud(w * 0.16, 6, w * 0.8, w * 0.4, green.dark, seed) +
  cloud(-w * 0.14, 6, w * 0.72, w * 0.3, green.middle, seed + 2)
export const tree = (h = 200, seed = 1, fruit = '', green = GREEN): Art => {
  const w = h * 0.74
  const c = -h * 0.56
  return (
    shade(w * 0.8) +
    fill(`M${-h * 0.035} 0L${-h * 0.025} ${c}h${h * 0.05}L${h * 0.045} 0Z`, green.trunk) +
    fill(`M${h * 0.012} 0V${c}h${h * 0.013}L${h * 0.045} 0Z`, green.bark) +
    stroke(
      `M0 ${c * 0.72}L${-h * 0.11} ${c * 0.98}M0 ${c * 0.84}L${h * 0.1} ${c * 1.06}`,
      green.trunk,
      h * 0.022,
    ) +
    cloud(0, c, w, h * 0.42, green.middle, seed, true) +
    cloud(w * 0.16, c + h * 0.08, w * 0.62, h * 0.24, green.dark, seed + 1, true) +
    cloud(-w * 0.13, c - h * 0.1, w * 0.56, h * 0.24, green.light, seed + 3, true) +
    (fruit
      ? each(
          [
            [-0.26, -0.02],
            [0.02, -0.18],
            [0.27, 0.05],
            [-0.06, 0.1],
            [0.18, -0.12],
            [-0.3, -0.2],
            [0.3, -0.1],
          ],
          ([x, y]) => circle(x * w, c + y * h, h * 0.026, fruit),
        )
      : '')
  )
}
export const tuft = (x: number, y: number, s: number, f: string): Art =>
  place(x, y, s, stroke('M-7 0q1-8-5-13M0 0v-17M7 0q-1-8 5-13', f, 3))
export const flowers = (x: number, y: number, s: number, f: string): Art =>
  place(
    x,
    y,
    s,
    each(
      [
        [-14, -3],
        [0, -9],
        [13, -2],
        [4, 3],
      ],
      ([a, b]) => circle(a, b, 4.5, f) + circle(a, b, 1.7, '#FFF7DC'),
    ),
  )
