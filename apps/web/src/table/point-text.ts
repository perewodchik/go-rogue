import { type Color, coordsOf, type Point } from '@tropa/go'
import { i18n } from '@tropa/i18n'

const COLUMNS = 'ABCDEFGHJKLMNOPQRST'

/** «D4». */
export function pointName(point: Point, size: number): string {
  const [x, y] = coordsOf(point)
  return `${COLUMNS[x]}${size - y}`
}
/** Пункт словами: «D4, чёрный камень». Счёт тот же, что у координат на доске. */
export function pointText(point: Point, size: number, stone: Color | undefined): string {
  const p = pointName(point, size)
  if (stone === 'B') return i18n.now.t('{p}, чёрный камень', { p })
  return stone ? i18n.now.t('{p}, белый камень', { p }) : i18n.now.t('{p}, пусто', { p })
}
