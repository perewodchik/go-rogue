// Доска партии: позиция после ходов, подсчёт, подсказка мёртвых камней.
import { judge } from '@tropa/engine'
import type { Board } from '@tropa/go'
import { type Color, otherColor, type Point, replay, score, sideOf } from '@tropa/go'
import type { SideCount, Stones } from '@tropa/protocol'
import { finishGame, type GameState } from './state.ts'

const PLAYOUTS: Record<number, number> = { 9: 600, 13: 400, 19: 240 }

type Log = readonly [Color, Point | null][]
const boardAfter = (size: number, setup: Stones, log: Log) =>
  replay(
    { size, black: setup.b, white: setup.w },
    log.map(([color, point]) => ({ color, point })),
  )

export const boardOf = (game: GameState): Board => boardAfter(game.n, game.setup, game.moves)

/** Чем закончилась доска: пункты подряд одной строкой, для маленькой картинки в истории. */
export function finalStones(size: number, setup: Stones, log: Log): { b: string; w: string } {
  const { black, white } = boardAfter(size, setup, log).stones()
  return { b: black.join(''), w: white.join('') }
}

export function countGame(game: GameState): Record<Color, SideCount> {
  const { B, W } = score(boardOf(game), game.dead, game.komi, game.counting)
  return { B, W }
}
/** Партия закончена по отметкам, которые сейчас стоят. */
export function finishCounted(game: GameState, now: number): void {
  const count = countGame(game)
  const lead = count.B.all - count.W.all
  const winner = lead > 0 ? 'B' : lead < 0 ? 'W' : null
  finishGame(game, { winner, by: 'score', diff: Math.abs(lead), count }, now)
}

/** Подсказка, с которой удобнее начать отмечать мёртвых. Решают игроки. */
export function suggestDead(game: GameState): Point[] {
  const board = boardOf(game)
  const { black, white } = board.stones()
  if (black.length + white.length < game.n) return []
  const next = sideOf(otherColor(game.moves.at(-1)![0]))
  return board.names(judge(board.grid, next, PLAYOUTS[game.n] ?? 240, Math.random).dead)
}
