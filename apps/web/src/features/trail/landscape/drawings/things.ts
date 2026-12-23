// Предметы: ограда, фонарь, скамейка, стол, посуда, доска, кот.
import {
  type Art,
  circle,
  each,
  ellipse,
  fill,
  INK,
  rect,
  repeat,
  shade,
  stroke,
  WHITE,
  WOOD,
} from './brush.ts'

export const fence = (w: number, hole = false): Art => {
  let s = ''
  const k = Math.round(w / 34)
  const a = -w / 2
  for (const y of [-34, -16])
    s += hole
      ? rect(a, y, w * 0.38, 7, WOOD.middle, 2) + rect(a + w * 0.66, y, w * 0.34, 7, WOOD.middle, 2)
      : rect(a, y, w, 7, WOOD.middle, 2)
  for (let i = 0; i <= k; i++)
    if (!(hole && i > k * 0.38 && i < k * 0.66))
      s +=
        rect(a + (i * w) / k - 5, -46, 10, 48, WOOD.dark, 3) +
        rect(a + (i * w) / k - 5, -46, 10, 6, WOOD.light, 3)
  return s
}
export const lamp = (h = 190): Art =>
  shade(40, 9) +
  rect(-9, -34, 18, 34, '#77706B', 3) +
  rect(-4, -h, 8, h, WOOD.dark) +
  stroke(`M3 ${-h + 34}q8-26 30-22t18 22`, WOOD.dark, 5) +
  fill(`M36 ${-h + 42}q3-20 17-20t19 24z`, '#A8866A') +
  ellipse(55, -h + 46, 16, 6, '#F9E3A8', `transform="rotate(8 55 ${-h + 46})"`)
export const bench = (): Art =>
  shade(150, 16, 4) +
  repeat(3, (i) => rect(-70, -72 + i * 13, 140, 9, i % 2 ? WOOD.middle : WOOD.light, 2)) +
  rect(-62, -76, 8, 76, WOOD.dark) +
  rect(54, -76, 8, 76, WOOD.dark) +
  rect(-78, -36, 156, 11, WOOD.light, 2) +
  rect(-78, -28, 156, 5, WOOD.dark, 2) +
  rect(-70, -24, 9, 24, WOOD.dark) +
  rect(61, -24, 9, 24, WOOD.dark)
export const table = (w = 130, h = 40): Art =>
  shade(w, 14) +
  rect(-w / 2 + 10, -h + 6, 9, h - 6, WOOD.dark) +
  rect(w / 2 - 19, -h + 6, 9, h - 6, WOOD.dark) +
  fill(`M${-w / 2 + 10} ${-h - 12}H${w / 2 - 10}L${w / 2} ${-h}H${-w / 2}Z`, WOOD.light) +
  rect(-w / 2, -h, w, 8, WOOD.middle)
export const pot = (c = '#8A6A55', c2 = '#6E5242'): Art =>
  stroke('M17-13q15-2 17-14', c, 7) +
  stroke('M-14-29q-2-19 9-20t11 18', c2, 4) +
  ellipse(0, -13, 20, 15, c) +
  fill('M4-28a20 15 0 010 30Q16-2 16-14T4-28Z', c2) +
  ellipse(0, -27, 9, 3.5, c2) +
  circle(0, -31, 3.5, c2)
export const cup = (f = WHITE): Art => fill('M-8-12h16l-3 12h-10z', f) + fill('M3-12h5l-3 12h-4z', '#DDD2BA')
// Доска на ножках в три четверти, на ней несколько камней.
/** Где лежит камень и белый ли он. */
type Stone = readonly [x: number, y: number, white: 0 | 1]
export const FEW: Stone[] = [
  [-22, -4, 0],
  [-4, -9, 1],
  [16, -5, 0],
  [2, 3, 0],
  [-14, 5, 1],
  [26, 4, 1],
]
export const goban = (stones: readonly Stone[] = FEW): Art =>
  shade(120, 20) +
  rect(-44, -16, 14, 16, WOOD.dark, 4) +
  rect(30, -16, 14, 16, WOOD.dark, 4) +
  fill('M-46-58H46L58-30H-58Z', '#E6BC7C') +
  fill('M-58-30H58V-14H-58Z', '#C08E58') +
  repeat(4, (i) => stroke(`M${-37 + i * 24.6}-55L${-46 + i * 30.6}-33`, '#B48650', 1.6)) +
  repeat(3, (i) => stroke(`M${-45 - i * 4.4} ${-52 + i * 9}H${45 + i * 4.4}`, '#B48650', 1.6)) +
  stones
    .map(
      ([x, y, w]) =>
        ellipse(x, y - 43, 8, 5, w ? '#CFC6B2' : '#141830') + ellipse(x, y - 45, 8, 5, w ? WHITE : INK),
    )
    .join('')
export const cushion = (f: string): Art =>
  ellipse(0, -6, 30, 11, '#0002') + ellipse(0, -10, 30, 11, f) + ellipse(0, -13, 22, 6, '#ffffff30')
export const bowl = (f: string, f2: string): Art =>
  shade(54, 12) +
  fill('M-26-24Q-24 0-9 0H9Q24 0 26-24Z', WOOD.dark) +
  fill('M8-24h18Q24 0 9 0H4Q12-8 8-24Z', WOOD.deep) +
  ellipse(0, -24, 26, 9, WOOD.deep) +
  each(
    [
      [-13, -26],
      [0, -29],
      [12, -26],
      [-5, -24],
      [7, -23],
    ],
    ([x, y], i) => ellipse(x, y, 8, 5, i % 2 ? f2 : f),
  )
export const lantern = (f = '#D9593B', f2 = '#B4432B'): Art =>
  stroke('M0-52v-12', WOOD.deep, 3) +
  rect(-10, -54, 20, 6, WOOD.deep, 2) +
  ellipse(0, -30, 20, 22, f) +
  fill('M6-51a20 22 0 010 42q13-6 13-21T6-51Z', f2) +
  repeat(3, (i) =>
    stroke(`M${-18 + (i === 1 ? -2 : 0)} ${-40 + i * 10}h${36 + (i === 1 ? 4 : 0)}`, f2, 1.6),
  ) +
  rect(-10, -11, 20, 6, WOOD.deep, 2)
export const cat = (): Art =>
  shade(78, 12) +
  fill('M-38 0q-4-34 28-36t40 22q8 0 8-8t7-7q6 2 4 14-4 17-28 15z', '#F3E7D2') +
  fill('M-12-35q24-3 36 11-14 12-32 3-9-5-4-14z', '#C9803F') +
  fill('M8-36q12 2 17 13-10 1-14-4z', '#3A3340') +
  fill('M-38-4q-12-24 2-38l8 8h8l8-9q12 16 2 32-14 17-28 7z', '#F3E7D2') +
  fill('M-36-42l8 8h8z', '#C9803F') +
  stroke('M-32-20q3 3 6 0M-20-20q3 3 6 0', '#3A3340', 2)
export const suitcase = (f = '#C4533A', f2 = '#9C3D29'): Art =>
  shade(86, 12) +
  stroke('M-14-52v-9h28v9', WOOD.deep, 5) +
  rect(-40, -52, 80, 52, f, 7) +
  rect(20, -52, 20, 52, f2, 7) +
  rect(-40, -32, 80, 7, f2) +
  rect(-26, -52, 7, 52, WOOD.light) +
  rect(16, -52, 7, 52, WOOD.light) +
  circle(-4, -14, 6, '#F3D27C')
export const basket = (f: string): Art =>
  shade(56, 12) +
  stroke('M-22-26q22-36 44 0', WOOD.dark, 5) +
  ellipse(0, -27, 26, 10, f) +
  fill('M-28-28H28L20 0H-20Z', WOOD.middle) +
  fill('M10-28H28L20 0H8Z', WOOD.dark) +
  stroke('M-26-18H26M-23-9H23', WOOD.deep, 1.6, 'opacity=".5"')
export const signpost = (): Art =>
  shade(60, 12) +
  rect(-5, -132, 10, 132, WOOD.dark, 3) +
  fill('M-8-124H40L54-111 40-98H-8Z', WOOD.light) +
  fill('M8-90H-40L-54-77-40-64H8Z', WOOD.middle) +
  fill('M-8-56H34L48-43 34-30H-8Z', WOOD.light)
