// Чем рисуем пейзаж. Манера одна: плоские пятна, приглушённые цвета, тень справа, без обводки.
// Каждый рисунок возвращает разметку SVG и стоит на точке (0, 0): низ предмета, середина по ширине.
export type Art = string

export const round = (value: number): number => Math.round(value * 10) / 10

export const rect = (x: number, y: number, w: number, h: number, color: string, corner = 0): Art =>
  `<rect x="${round(x)}" y="${round(y)}" width="${round(w)}" height="${round(h)}"${corner ? ` rx="${corner}"` : ''} fill="${color}"/>`
export const circle = (x: number, y: number, r: number, color: string): Art =>
  `<circle cx="${round(x)}" cy="${round(y)}" r="${round(r)}" fill="${color}"/>`
export const ellipse = (x: number, y: number, rx: number, ry: number, color: string, extra = ''): Art =>
  `<ellipse cx="${round(x)}" cy="${round(y)}" rx="${round(rx)}" ry="${round(ry)}" fill="${color}" ${extra}/>`
/** Пятно по контуру. */
export const fill = (path: string, color: string, extra = ''): Art =>
  `<path d="${path}" fill="${color}" ${extra}/>`
export const stroke = (path: string, color: string, width: number, extra = ''): Art =>
  `<path d="${path}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`
/** Ставит рисунок в другое место и меняет его величину. */
export const place = (x: number, y: number, scale: number, art: Art): Art =>
  `<g transform="translate(${round(x)} ${round(y)})${scale === 1 ? '' : ` scale(${scale})`}">${art}</g>`

export const repeat = (count: number, draw: (i: number) => Art): Art =>
  Array.from({ length: count }, (_, i) => draw(i)).join('')
export const each = <const Row>(rows: readonly Row[], draw: (row: Row, i: number) => Art): Art =>
  rows.map(draw).join('')
/** Чередует цвета. */
export const pick = <T>(list: readonly T[], i: number): T => list[i % list.length]!

export const WOOD = { light: '#D8AB74', middle: '#C1936A', dark: '#8F694D', deep: '#6B4B3A' }
export const CREAM = '#F6E9CC'
/** Чёрный и белый камни. */
export const INK = '#22283F'
export const WHITE = '#FBF7EC'

/** Тень на земле под предметом. */
export const shade = (w: number, h = w * 0.13, x = 0): Art =>
  ellipse(x + w * 0.05, 1, w / 2, h / 2, '#16323A', 'opacity=".13"')
