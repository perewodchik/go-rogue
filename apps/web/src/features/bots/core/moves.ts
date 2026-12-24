// Запись партии одной строкой: по две буквы на ход, чёрные и белые по очереди.
import { Board, type Color, type Move, type Point } from '@tropa/go'

export const SIZE = 9
export const KOMI = 6.5
const PASS = 'tt'

export const packMoves = (moves: readonly Move[]): string => moves.map(({ point }) => point ?? PASS).join('')

export const unpackMoves = (text: string): Move[] =>
  (text.match(/../g) ?? []).map((point, i): Move => ({
    color: i % 2 ? 'W' : 'B',
    point: point === PASS ? null : (point as Point),
  }))

export const turnAfter = (count: number): Color => (count % 2 ? 'W' : 'B')

export function boardAfter(moves: readonly Move[], count = moves.length): Board {
  const board = new Board(SIZE)
  for (const move of moves.slice(0, count)) board.play(move)
  return board
}
