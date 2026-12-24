import { type Color, coordsOf, type Point } from '@tropa/go'
import type { Decision, Why } from '../../../table/index.ts'

const COLUMNS = 'ABCDEFGHJKLMNOPQRST'
/** D4, как на краю доски. */
export function nameOf(point: Point | null, size: number): string {
  if (!point) return 'пас'
  const [x, y] = coordsOf(point)
  return `${COLUMNS[x]}${size - y}`
}
export const percent = (part: number): string => `${Math.round(part * 100)}%`
export const colorName = (color: Color): string => (color === 'B' ? 'чёрные' : 'белые')

const REASONS: Record<Why, string> = {
  best: 'лучший из просмотренных',
  slack: 'нарочно взял не лучший: такой характер',
  corner: 'занял пустой угол, не думая',
  urgent: 'снимает или спасает камень, не думая',
  late: 'проверил, не пора ли пасовать: рано, этот ход ещё нужен',
  pass: 'выгодных ходов нет',
  resign: 'шанс меньше 4%, сдаётся',
}
export function reasonOf({ why, gain }: Decision): string {
  const more = gain === undefined ? '' : `. Ход даёт ${(gain * 100).toFixed(0)}%, нужно не меньше 8%`
  return REASONS[why] + more
}
