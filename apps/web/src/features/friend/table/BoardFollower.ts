// Доска партии по ссылке: последний ход, а при подсчёте мёртвые камни и земля.
import { type Point, type Score, score } from '@tropa/go'
import type { GameView } from '@tropa/protocol'
import { boardOf, MoveFollower, type TableController } from '../../../table/index.ts'

export const scoreOf = (game: GameView): Score => score(boardOf(game), game.dead, game.komi, game.counting)
/** На доске и на дощечках счёт: договариваются о мёртвых или партия досчитана. */
export const isCounted = ({ phase, result }: GameView): boolean =>
  phase === 'score' || (phase === 'end' && result?.by === 'score')

export const followGame = (table: TableController): MoveFollower<GameView> =>
  new MoveFollower(table, (game) => {
    table.seats(game.you || 'B')
    decorate(table, game)
  })

function decorate(table: TableController, game: GameView): void {
  if (isCounted(game)) {
    const dead = new Set(game.dead)
    const { B, W } = scoreOf(game).territory
    const empty = (points: Point[]) => points.filter((point) => !dead.has(point))
    table.territory({ B: empty(B), W: empty(W) })
    table.marks(game.dead.map((point) => ({ point, kind: 'cross' })))
    return
  }
  const last = game.moves.at(-1)?.p
  table.territory(null)
  table.marks(last ? [{ point: last, kind: 'last' }] : [])
}
