// Ходы OGS в нашем виде: чей камень, какая доска, какие мёртвые.
import { Board, type Color, type Move, otherColor, type Point, pointAt, type Position } from '@tropa/go'
import type { GameData, RawMove } from './types.ts'

/** Пункты OGS пишет подряд одной строкой, буквы те же, что у нас. */
export const toPoints = (text: string | undefined): Point[] => text?.match(/../g) ?? []

/** Чей ход с этим номером. Фору чёрные ставят сами, если так договорились. */
export function colorAt(data: GameData, index: number, raw?: RawMove): Color {
  const side = raw?.[3]
  if (side === 1 || side === 2) return side === 1 ? 'B' : 'W'
  const handicap = data.free_handicap_placement ? (data.handicap ?? 0) : 0
  if (index < handicap) return 'B'
  if (handicap > 1) return (index - handicap) % 2 ? 'B' : 'W'
  const first = data.initial_player === 'white' ? 'W' : 'B'
  return index % 2 ? otherColor(first) : first
}
export const toMove = (data: GameData, index: number, raw: RawMove): Move => ({
  color: colorAt(data, index, raw),
  point: raw[0] < 0 ? null : pointAt(raw[0], raw[1]),
})
export const setupOf = ({ width, initial_state: start }: GameData): Position => ({
  size: width,
  black: toPoints(start?.black),
  white: toPoints(start?.white),
})
/** Правила проверил сервер, спорить с ним незачем. */
export function boardAfter(setup: Position, moves: readonly Move[]): Board {
  const board = Board.from(setup)
  for (const move of moves) board.force(move)
  return board
}
