// Доска на ножках в три четверти: верх с сеткой, толстый бок, на пересечениях камни.
import { type Art, ellipse, fill, INK, repeat, round, shade, stroke, WHITE } from './brush.ts'

const TOP = '#EBC487'
const GLOW = '#F4D6A2'
const FRONT = '#CB9A60'
const SIDE = '#B5834C'
const FOOT = '#A47443'
const FOOT_FAR = '#805836'
const INKED = '#A8773F'

/** Верх доски: дальний край уже ближнего. */
const FAR = { y: -57, half: 45 }
const NEAR = { y: -29, half: 58 }
const LINES = 7
/** Поле вокруг сетки, доля стороны. */
const MARGIN = 0.09

/** Точка верха: across от −1 до 1, away от 0 у дальнего края до 1 у ближнего. */
function spot(across: number, away: number): [x: number, y: number] {
  // Дальние ряды теснее ближних, как в перспективе.
  const k = away / (away + ((1 - away) * NEAR.half) / FAR.half)
  return [across * (FAR.half + (NEAR.half - FAR.half) * k), FAR.y + (NEAR.y - FAR.y) * k]
}
const cell = (i: number): number => MARGIN + ((1 - 2 * MARGIN) * i) / (LINES - 1)
const crossing = (column: number, row: number) => spot(2 * cell(column) - 1, cell(row))
const line = (from: [number, number], to: [number, number]): Art =>
  stroke(`M${from.map(round).join(' ')}L${to.map(round).join(' ')}`, INKED, 1.2)

/** Где лежит камень, считая с нуля от дальнего левого угла, и белый ли он. */
type Stone = readonly [column: number, row: number, white: 0 | 1]
const FEW: Stone[] = [
  [4, 1, 1],
  [1, 1, 0],
  [3, 2, 0],
  [5, 3, 0],
  [2, 4, 1],
  [4, 5, 1],
  [1, 6, 0],
]
function stone([column, row, white]: Stone): Art {
  const [x, y] = crossing(column, row)
  const r = 6.6 + row * 0.22
  return (
    ellipse(x + 1.6, y + 0.6, r, r * 0.46, '#5E3F1E', 'opacity=".35"') +
    ellipse(x, y - 1.6, r, r * 0.52, white ? '#CFC6B2' : '#10142A') +
    ellipse(x, y - 2.8, r, r * 0.48, white ? WHITE : INK) +
    ellipse(x - r * 0.32, y - 4, r * 0.34, r * 0.13, white ? '#FFFFFF' : '#5A6385')
  )
}
/** Ножка с перехватом, как у настоящей доски. */
const foot = (x: number, y: number, color: string): Art =>
  fill(`M${x - 9} ${y - 14}h18q3 6-3 9q0 5-3 5h-6q-3 0-3-5q-6-3-3-9Z`, color)

export const goban = (stones: readonly Stone[] = FEW): Art =>
  shade(120, 20) +
  foot(-30, -3, FOOT_FAR) +
  foot(30, -3, FOOT_FAR) +
  foot(-44, 1, FOOT) +
  foot(44, 1, FOOT_FAR) +
  fill('M-58-30H58V-14q0 2-2 2H-56q-2 0-2-2Z', FRONT) +
  fill('M26-30H58V-14q0 2-2 2H20Z', SIDE) +
  fill(`M${-FAR.half} ${FAR.y}H${FAR.half}L${NEAR.half} ${NEAR.y}H${-NEAR.half}Z`, TOP) +
  fill(`M${-FAR.half} ${FAR.y}H-8L-22 ${NEAR.y}H${-NEAR.half}Z`, GLOW, 'opacity=".55"') +
  repeat(LINES, (i) => line(crossing(i, 0), crossing(i, LINES - 1))) +
  repeat(LINES, (i) => line(crossing(0, i), crossing(LINES - 1, i))) +
  stroke(`M${-NEAR.half + 1} ${NEAR.y}H${NEAR.half - 1}`, GLOW, 1.8) +
  [...stones]
    .sort((a, b) => a[1] - b[1])
    .map(stone)
    .join('')
