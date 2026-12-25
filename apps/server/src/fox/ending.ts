// Подсчёт и конец партии на Fox.
import { type Color, pointAt } from '@tropa/go'
import type { FoxCount, FoxResult } from '@tropa/protocol'
import { colorIn } from './opening.ts'
import type { Message } from './wire.ts'

const REASON: Partial<Record<number, FoxResult['by']>> = {
  2: 'time',
  3: 'resign',
  7: 'away',
  8: 'void',
  10: 'void',
  14: 'time',
}
/** Разница бывает меньше нуля: тогда это не очки, а особый конец. */
const SPECIAL: Partial<Record<number, FoxResult['by']>> = { [-1]: 'resign', [-2]: 'time', [-3]: 'away' }
const DRAW = 3

/** first: с какого поля идут победитель, разница, причина. */
export const readResult = (from: Message, first: number): FoxResult =>
  resultOf(from.number(first), from.signed(first + 1), from.number(first + 2))

/** unit: сколько в одном очке. По китайским правилам Fox считает камнями, камень это два очка. */
export function resultOf(code: number, points: number, reason: number, unit = 50): FoxResult {
  const winner = colorIn(code)
  const by = REASON[reason] ?? SPECIAL[points]
  if (by === 'void') return { winner: null, by, diff: null }
  if (by && winner) return { winner, by, diff: null }
  if (code === DRAW) return { winner: null, by: 'score', diff: 0 }
  if (winner && points > 0) return { winner, by: 'score', diff: points / unit }
  return { winner, by: 'other', diff: null }
}

/** Fox посчитал: карта земли это цифра на каждый пункт, 1 чёрным, 2 белым. */
export function readCount(from: Message, size: number): FoxCount {
  const all = size * size
  const black = from.float(6)
  const hasPoints = from.has(6) && black >= 0 && black <= all
  const map = from.bytes(5).toString('latin1')
  const isMap = size === 19 && /^[012]{361}/.test(map)
  const of = (digit: string) =>
    Array.from({ length: all }, (_, i) => i)
      .filter((i) => map[i] === digit)
      .map((i) => pointAt(i % size, Math.floor(i / size)))
  const points: Record<Color, number> | null = hasPoints ? { B: black, W: all - black } : null
  return {
    stage: 'offer',
    winner: colorIn(from.number(8)),
    points,
    land: isMap ? { B: of('1'), W: of('2') } : null,
  }
}
