import { type Color, coordsOf, type Point } from '@tropa/go'
import { i18n } from '@tropa/i18n'

const COLUMNS = 'ABCDEFGHJKLMNOPQRST'

/** Пункт словами: «D4, чёрный камень». Счёт тот же, что у координат на доске. */
export function pointText(point: Point, size: number, stone: Color | undefined): string {
  const [x, y] = coordsOf(point)
  const p = `${COLUMNS[x]}${size - y}`
  if (stone === 'B') return i18n.now.t('{p}, чёрный камень', { p })
  return stone ? i18n.now.t('{p}, белый камень', { p }) : i18n.now.t('{p}, пусто', { p })
}
