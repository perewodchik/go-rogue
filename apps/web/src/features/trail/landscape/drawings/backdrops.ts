// Что стоит за гребнем холма: заросли, деревня, улица, сад, платаны.
import { type Art, fill, pick, place, rect } from './brush.ts'
import { cloud, tree } from './greenery.ts'
import { house, hut } from './station.ts'
import { fence, lamp } from './things.ts'
import { planter, townhouse } from './town.ts'

/** От края страницы x0 внутрь до x1. base: высота гребня в точке, seed: чтобы соседние не повторялись. */
export type Backdrop = (x0: number, x1: number, base: (x: number) => number, seed: number) => Art
export const hillside: Backdrop = (x0, x1, base, k) => {
  const w = Math.abs(x1 - x0)
  const s = Math.sign(x1 - x0)
  if (w < 70) return ''
  let a = ''
  let b = ''
  const top = Math.min(1, w / 420)
  for (let u = 40, i = 0; u < w - 30; i++) {
    const inner = 1 - u / w
    const h = (52 + 92 * inner * top) * (i % 2 ? 0.82 : 1)
    const c = h * 1.7
    a += cloud(x0 + s * u, base(x0 + s * u) + 14, c, h, i % 2 ? '#86AF7B' : '#78A473', k + i)
    if (i % 2 === 0)
      b += cloud(
        x0 + s * (u + c * 0.34),
        base(x0 + s * (u + c * 0.34)) + 14,
        c * 0.72,
        h * 0.56,
        '#9FC389',
        k + i + 5,
      )
    u += c * 0.56
  }
  if (w > 260 && k % 2)
    a = place(x0 + s * w * 0.42, base(x0 + s * w * 0.42) + 6, 1, tree(180 + (k % 3) * 16, k)) + a
  return a + b
}
export const hedge: Backdrop = (x0, x1, base, k) => {
  const w = Math.abs(x1 - x0)
  const s = Math.sign(x1 - x0)
  let a = ''
  for (let u = 24, i = 0; u < w - 30; i++) {
    const c = 74 + ((i * 31 + k * 17) % 46)
    a += cloud(
      x0 + s * u,
      base(x0 + s * u) + 14,
      c,
      30 + ((i * 13) % 16),
      pick(['#78A473', '#8DB77F', '#86AF7B'], i),
      k + i,
    )
    u += c * 0.8
  }
  return a
}
export const village: Backdrop = (x0, x1, base, k) => {
  const w = Math.abs(x1 - x0)
  const s = Math.sign(x1 - x0)
  return (
    (w > 330
      ? place(x0 + s * 190, base(x0 + s * 190) + 8, 1, house()) +
        (w > 560 ? place(x0 + s * 420, base(x0 + s * 420) + 8, 1, hut()) : '')
      : '') + hedge(x0, x1, base, k)
  )
}
/** Дома улицы: ширина, высота, стена, крыша, ставни. */
const HOUSES = [
  [150, 250, '#EBCBA4', '#A5553F', '#5E8F8C'],
  [120, 200, '#D9A08C', '#7D4A56', '#F7EDD8'],
  [170, 226, '#A9C4BA', '#A5553F', '#7A5748'],
  [132, 276, '#F2E2C4', '#96493A', '#B5594E'],
  [150, 210, '#DDB06C', '#7D4A56', '#4F8A8B'],
] as const
export const street: Backdrop = (x0, x1, base, k) => {
  const w = Math.abs(x1 - x0)
  const s = Math.sign(x1 - x0)
  let a = ''
  let u = -40
  let i = k
  for (; u < w - 110; i++) {
    const [c, h, wall, roof, shutters] = pick(HOUSES, i)
    if (u + c > w) break
    a += place(x0 + s * (u + c / 2), base(x0 + s * (u + c / 2)) + 3, 1, townhouse(c, h, wall, roof, shutters))
    u += c
  }
  return (
    a +
    (w - u > 60
      ? place(x0 + s * (u + 40), base(x0 + s * (u + 40)) + 3, 1, planter(k % 2 ? '#D66A86' : '#F1C24B'))
      : '')
  )
}
// Ряд посреди раздела: сад с оградой у станции, платаны с фонарями на рынке.
export const orchard: Backdrop = (x0, x1, base, k) => {
  const w = Math.abs(x1 - x0)
  const s = Math.sign(x1 - x0)
  if (w < 90) return ''
  let a = ''
  let b = ''
  for (let u = 46, i = 0; u < w - 40; u += 104, i++)
    a += place(
      x0 + s * u,
      base(x0 + s * u) + 2,
      1,
      tree(128 + ((i + k) % 3) * 14, i + k, i % 2 ? '#E08A3C' : '#D9593B'),
    )
  for (let u = 60; u < w - 30; u += 118) b += place(x0 + s * u, base(x0 + s * u) + 8, 0.8, fence(140))
  return a + b
}
export const planes: Backdrop = (x0, x1, base, k) => {
  const w = Math.abs(x1 - x0)
  const s = Math.sign(x1 - x0)
  let a = ''
  for (let u = 56, i = 0; u < w - 50; u += i % 2 ? 92 : 112, i++) {
    const x = x0 + s * u
    const y = base(x) + 2
    a +=
      i % 2
        ? place(x, y, 1, lamp(168))
        : place(
            x,
            y,
            1,
            tree(176 + ((i + k) % 3) * 12, i + k) +
              fill('M-30-18H30L24 2H-24Z', '#B9694A') +
              rect(-34, -22, 68, 8, '#C97C58', 3),
          )
  }
  return a
}
