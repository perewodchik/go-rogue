// Пометки на снимке: обвёл или нажал. Координаты в точках страницы.
import type { Point } from '@tropa/go'

export type Spot = [x: number, y: number]
export type Mark = (
  | { x: number; y: number; pts?: undefined }
  /** Линия, которой обвели. */
  | { pts: Spot[] }
) & {
  /** Что под пометкой: элемент страницы и пункт на доске. */
  on?: string
  point?: Point
}
type Frame = [left: number, top: number, right: number, bottom: number]
const RED = 'rgb(222 27 67)'
const RADIUS = 16

/** unit: сколько точек страницы в одной точке картинки на экране. */
export function frameOf(mark: Mark, unit: number): Frame {
  if (!mark.pts) {
    const { x, y } = mark
    const side = RADIUS * unit
    return [x - side, y - side, x + side, y + side]
  }
  const xs = mark.pts.map(([x]) => x)
  const ys = mark.pts.map(([, y]) => y)
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]
}

function curve(spots: readonly Spot[]): string {
  const middle = ([x1, y1]: Spot, [x2, y2]: Spot) => `${(x1 + x2) / 2},${(y1 + y2) / 2}`
  const bends = spots.slice(1, -1).map((spot, i) => `Q${spot} ${middle(spot, spots[i + 2]!)}`)
  return `M${spots[0]}${bends.join('')}L${spots.at(-1)}`
}

function drawMark(mark: Mark, unit: number): string {
  const shape = mark.pts
    ? `<path d="${curve(mark.pts)}"`
    : `<circle cx="${mark.x}" cy="${mark.y}" r="${RADIUS * unit}"`
  const line = (color: string, width: number) =>
    `${shape} fill="none" stroke-linecap="round" stroke-linejoin="round" stroke="${color}" stroke-width="${width * unit}"/>`
  return line('white', 8) + line(RED, 4)
}
/** Номер стоит у правого верхнего края пометки. */
function drawNumber(mark: Mark, no: number, size: { w: number; h: number }, unit: number): string {
  const radius = 12 * unit
  const [x, y] = mark.pts
    ? mark.pts.reduce((best, spot) => (spot[0] - spot[1] > best[0] - best[1] ? spot : best))
    : [mark.x + 11 * unit, mark.y - 11 * unit]
  const within = (value: number, side: number) =>
    Math.min(side - radius - 2 * unit, Math.max(radius + 2 * unit, value))
  const [cx, cy] = [within(x, size.w), within(y, size.h)]
  return (
    `<circle cx="${cx}" cy="${cy}" r="${radius}" fill="${RED}" stroke="white" stroke-width="${2 * unit}"/>` +
    `<text x="${cx}" y="${cy}" dy=".36em" text-anchor="middle" fill="white" font-weight="800" ` +
    `font-family="Nunito, 'Segoe UI', sans-serif" font-size="${15 * unit}">${no}</text>`
  )
}
/** Разметка SVG: одна и та же на экране и на картинке, которая уходит. live: линию ещё ведут. */
export function drawMarks(
  marks: readonly Mark[],
  size: { w: number; h: number },
  unit: number,
  live?: Spot[] | null,
): string {
  const done = marks.map((mark, i) => drawMark(mark, unit) + drawNumber(mark, i + 1, size, unit))
  return done.join('') + (live ? drawMark({ pts: live }, unit) : '')
}

async function load(url: string): Promise<HTMLImageElement> {
  const image = new Image()
  image.src = url
  await image.decode()
  return image
}
/** Впечатывает пометки в снимок, чтобы его можно было смотреть чем угодно. */
export async function burnMarks(shot: { url: string; w: number; h: number }, marks: Mark[]): Promise<string> {
  const { url, w, h } = shot
  if (!marks.length) return url
  const over = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${drawMarks(marks, shot, Math.max(1, w / 1000))}</svg>`
  try {
    const picture = await load(url)
    const drawn = await load(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(over)}`)
    const canvas = document.createElement('canvas')
    canvas.width = picture.naturalWidth
    canvas.height = picture.naturalHeight
    const paper = canvas.getContext('2d')!
    paper.drawImage(picture, 0, 0)
    paper.drawImage(drawn, 0, 0, canvas.width, canvas.height)
    return canvas.toDataURL('image/jpeg', 0.86)
  } catch {
    return url
  }
}
