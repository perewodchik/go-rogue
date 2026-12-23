// Город: лотки, дома, фонтан, велосипед.
import { type Art, circle, each, ellipse, fill, place, rect, repeat, shade, stroke, WOOD } from './brush.ts'
import { cloud } from './greenery.ts'

const BOX =
  rect(-44, -34, 88, 34, WOOD.middle, 3) +
  rect(22, -34, 22, 34, WOOD.dark, 3) +
  rect(-44, -19, 88, 3, WOOD.deep)
/** Ящик без фруктов: на него ставят доску. */
export const crateBox = (): Art => shade(92, 13) + BOX
export const crate = (f: string, f2: string): Art =>
  shade(92, 13) +
  repeat(5, (i) => circle(-32 + i * 16, -36, 10, i % 2 ? f2 : f)) +
  repeat(4, (i) => circle(-24 + i * 16, -44, 10, i % 2 ? f : f2)) +
  BOX
/** Навес в полоску. */
export const awning = (w: number, a: string, b: string, y: number): Art => {
  const k = Math.round(w / 26)
  const c = w / k
  return (
    repeat(k, (i) =>
      fill(
        `M${-w / 2 + 18 + (i * (w - 36)) / k} ${y - 44}h${(w - 36) / k}L${-w / 2 + (i + 1) * c} ${y}v8a${c / 2} ${c / 2} 0 01-${c} 0v-8z`,
        i % 2 ? b : a,
      ),
    ) + rect(-w / 2 + 16, y - 50, w - 32, 8, WOOD.dark, 3)
  )
}
export const stall = (a: string, b: string, wall: string, goods: Art, w = 210): Art =>
  shade(w * 1.05, 24, 6) +
  rect(-w / 2 + 12, -164, w - 24, 164, wall) +
  rect(w / 2 - 46, -164, 34, 164, '#0002') +
  place(0, -58, 1, goods) +
  rect(-w / 2 + 4, -170, 9, 170, WOOD.dark) +
  rect(w / 2 - 13, -170, 9, 170, WOOD.dark) +
  fill(`M${-w / 2 + 6}-66H${w / 2 - 6}L${w / 2 + 6}-54H${-w / 2 - 6}Z`, WOOD.light) +
  rect(-w / 2 - 6, -54, w + 12, 46, WOOD.middle) +
  rect(w / 2 - 34, -54, 40, 46, WOOD.dark) +
  rect(-w / 2 - 6, -34, w + 12, 3, WOOD.deep) +
  awning(w + 34, a, b, -160)
export const rolls = (colors: readonly string[]): Art =>
  each(colors, (color, i) => {
    const x = -62 + i * 26
    const h = 52 + ((i * 13) % 22)
    return (
      rect(x, -h, 21, h, color, 8) +
      rect(x + 16, -h, 5, h, '#0002', 3) +
      ellipse(x + 10.5, 2 - h, 10, 4, '#fff5')
    )
  })
export const vases = (): Art =>
  fill('M-56 0q-14-26 4-38v-9h18v9q18 12 4 38z', '#4F8A8B') +
  fill('M-14 0q-10-18 0-32l-4-10h30l-4 10q10 14 0 32z', '#C98B4E') +
  fill('M34 0q-20-20 6-46 26 26 6 46z', '#7B5A78') +
  fill('M-38 0h12q14-26-4-38v-9h-8z', '#0002') +
  fill('M6 0h2q10-14 0-32l4-10h-6z', '#0002')
export const spool = (f: string, f2: string): Art =>
  rect(-17, -46, 34, 7, WOOD.light, 2) +
  rect(-17, -7, 34, 7, WOOD.light, 2) +
  rect(-13, -40, 26, 34, f, 3) +
  rect(4, -40, 9, 34, f2, 2) +
  stroke('M-12-31H12M-12-23H12M-12-15H12', f2, 1.6)
export const townhouse = (w: number, h: number, wall: string, roof: string, shutters: string): Art => {
  const k = Math.max(2, Math.round(w / 62))
  const c = w / k
  const x0 = -w / 2
  let s = rect(x0, -h, w, h, wall) + rect(x0 + w * 0.84, -h, w * 0.16, h, '#00000012')
  const rows = Math.max(1, Math.floor((h - 74) / 66))
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < k; i++) {
      const x = x0 + c * (i + 0.5)
      const y = -h + 22 + j * 66
      s +=
        rect(x - 21, y, 7, 38, shutters) +
        rect(x + 14, y, 7, 38, shutters) +
        rect(x - 14, y, 28, 38, '#F7EDD8') +
        rect(x - 11, y + 3, 22, 32, '#5D7189') +
        fill(`M${x - 11} ${y + 3}h22L${x - 11} ${y + 26}Z`, '#8299AE') +
        rect(x - 16, y + 38, 32, 4, '#F7EDD8')
    }
  for (let i = 0; i < k; i++) {
    const x = x0 + c * (i + 0.5)
    s +=
      i % 2
        ? rect(x - 13, -46, 26, 46, WOOD.deep, 3) + circle(x + 7, -22, 2, WOOD.light)
        : rect(x - 19, -50, 38, 30, '#F7EDD8') + rect(x - 16, -47, 32, 24, '#F0C878')
  }
  return (
    s +
    fill(`M${x0 - 9} ${-h + 4}L${x0 + 8} ${-h - 34}H${-x0 - 8}L${-x0 + 9} ${-h + 4}Z`, roof) +
    fill(`M${x0 + w * 0.7} ${-h - 34}H${-x0 - 8}L${-x0 + 9} ${-h + 4}H${x0 + w * 0.8}Z`, '#0000001a') +
    rect(x0 - 9, -h, w + 18, 6, '#0002')
  )
}
export const fountain = (): Art =>
  ellipse(6, -10, 118, 30, '#16323A', 'opacity=".12"') +
  ellipse(0, -14, 112, 30, '#C9B8A8') +
  fill('M-112-34v20a112 30 0 00224 0v-20z', '#B7A392') +
  fill('M40-6a112 30 0 0072-10v-20H40z', '#0001') +
  ellipse(0, -36, 112, 28, '#DCCDBE') +
  ellipse(0, -36, 98, 22, '#8FC3D2') +
  ellipse(-16, -40, 66, 12, '#A6D3DD') +
  fill('M-10-38L-7-92H7L10-38Z', '#B7A392') +
  ellipse(0, -94, 40, 11, '#C9B8A8') +
  ellipse(0, -97, 34, 7, '#A6D3DD') +
  fill('M-4-96L-3-122H3L4-96Z', '#B7A392') +
  stroke('M0-126q-26-12-30 26M0-126q26-12 30 26', '#D5EDF0', 4) +
  circle(0, -124, 6, '#DCCDBE')
export const planter = (f = '#D66A86'): Art =>
  shade(56, 11) +
  cloud(0, -28, 60, 34, '#78A473', 2) +
  each(
    [
      [-16, -40],
      [2, -52],
      [17, -38],
      [-3, -34],
    ],
    ([x, y]) => circle(x, y, 5, f),
  ) +
  fill('M-24-30H24L18 0H-18Z', '#B9694A') +
  fill('M8-30H24L18 0H6Z', '#93503A') +
  rect(-27, -34, 54, 8, '#C97C58', 3)
export const bike = (): Art =>
  shade(118, 12) +
  `<g fill="none" stroke="#3D2C3A" stroke-width="5"><circle cx="-36" cy="-24" r="22"/><circle cx="38" cy="-24" r="22"/></g>` +
  stroke('M-36-24L-18-58H20L38-24M-18-58L2-24L20-58M-36-24H2', '#C4483E', 6) +
  stroke('M-26-66h16M20-58l-4-14h14', '#3D2C3A', 5) +
  rect(-64, -82, 40, 26, WOOD.light, 3) +
  rect(-34, -82, 10, 26, WOOD.middle, 3) +
  rect(-64, -72, 40, 4, WOOD.dark)
