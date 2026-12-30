// Запись партии одной строкой: по две буквы на ход, чёрные и белые по очереди.
import { Board, type Color, type Move, type Point } from '@tropa/go'

/** На каких досках играют. У каждой свой счёт: на большой доске тот же бот другой силы. */
export const SIZES = [9, 13, 19] as const
export const KOMI = 6.5
const PASS = 'tt'

export const packMoves = (moves: readonly Move[]): string => moves.map(({ point }) => point ?? PASS).join('')

export const unpackMoves = (text: string): Move[] =>
  (text.match(/../g) ?? []).map((point, i): Move => ({
    color: i % 2 ? 'W' : 'B',
    point: point === PASS ? null : (point as Point),
  }))

export const turnAfter = (count: number): Color => (count % 2 ? 'W' : 'B')

export function boardAfter(moves: readonly Move[], size: number, count = moves.length): Board {
  const board = new Board(size)
  for (const move of moves.slice(0, count)) board.play(move)
  return board
}
