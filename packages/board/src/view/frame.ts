// Где на холсте доска, пункты и камни. Чистые расчёты.
import { coordsOf, type Point, pointAt } from '@tropa/go'
import type { View } from './crop.ts'

export interface Spot {
  x: number
  y: number
  r: number
}
/** Размеры доски внутри её места на странице. */
export interface Frame {
  view: View
  cell: number
  x: number
  y: number
  width: number
  height: number
  /** Высота торца. */
  lip: number
  /** Поле от края доски до первой линии. */
  margin: number
  coords: boolean
  flat: boolean
}
export interface FrameOptions {
  coords: boolean
  /** Без толщины и тени. */
  flat: boolean
}

/** Торец и место под тень, в ширинах доски. seat: сколько торца учтено, когда доску ставят в середину. */
const THICK = { lip: 0.052, seat: 0.036, shadow: 0.03 }

/** Высота места под доску при ширине 1: доска с торцом и тенью занимает его без остатка. */
export function heightRatio(
  view: View,
  { coords = false, flat = false }: Partial<FrameOptions> = {},
): number {
  const border = coords ? 1.06 : 0.74
  const across = view.x1 - view.x0 + border * 2
  const down = view.y1 - view.y0 + border * 2
  const { seat, shadow } = flat ? { seat: 0, shadow: 0 } : THICK
  return (down + across * (seat + shadow)) / (across * (1 + shadow))
}

export function frameFor(width: number, height: number, view: View, { coords, flat }: FrameOptions): Frame {
  const border = coords ? 1.06 : 0.74
  const across = view.x1 - view.x0 + border * 2
  const down = view.y1 - view.y0 + border * 2
  const { lip, seat, shadow } = flat ? { lip: 0, seat: 0, shadow: 0 } : THICK
  const cell = Math.min(width / (across * (1 + shadow)), height / (down + across * (seat + shadow)))
  const board = { width: across * cell, height: down * cell }
  return {
    view,
    cell,
    ...board,
    lip: lip * board.width,
    x: (width - board.width) / 2,
    y: (height - board.height - seat * board.width) / 2,
    margin: border * cell,
    coords,
    flat,
  }
}

/** Пункт на холсте. */
export function spotOf(frame: Frame, point: Point): Spot {
  const [x, y] = coordsOf(point)
  return {
    x: frame.x + frame.margin + (x - frame.view.x0) * frame.cell,
    y: frame.y + frame.margin + (y - frame.view.y0) * frame.cell,
    r: frame.cell * 0.48,
  }
}

/** Случайное число, которое зависит только от пункта. */
export function scatter(point: Point, kind: number): number {
  const v = Math.sin((point.charCodeAt(0) * 12.9898 + point.charCodeAt(1) * 78.233) * (kind + 1)) * 43758.5453
  return v - Math.floor(v)
}

/** Камни кладут руками, поэтому каждый стоит чуть мимо пункта. */
export function seatOf(frame: Frame, point: Point): Spot {
  const spot = spotOf(frame, point)
  return {
    x: spot.x + (scatter(point, 0) - 0.5) * frame.cell * 0.05,
    y: spot.y + (scatter(point, 1) - 0.5) * frame.cell * 0.05,
    r: spot.r,
  }
}

export function pointUnder(frame: Frame, x: number, y: number): Point | null {
  const { view, cell, margin } = frame
  const column = Math.round((x - frame.x - margin) / cell) + view.x0
  const row = Math.round((y - frame.y - margin) / cell) + view.y0
  const outside = column < view.x0 || row < view.y0 || column > view.x1 || row > view.y1
  return outside ? null : pointAt(column, row)
}

export function isShown({ view }: Frame, point: Point): boolean {
  const [x, y] = coordsOf(point)
  return x >= view.x0 && x <= view.x1 && y >= view.y0 && y <= view.y1
}
