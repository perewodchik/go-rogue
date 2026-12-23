// Поиск важных мест: не больше трёх ходов, где партия заметно изменилась.
import { DEEP } from '@tropa/engine'
import type { Point } from '@tropa/go'
import type { Match } from './match.ts'

export interface Moment {
  /** Какой это ход, считая с нуля. */
  index: number
  played: Point
  best: Point
  /** Другие хорошие ходы. */
  others: Point[]
  /** Шанс при лучшем ходе и сколько из него потеряно. */
  top: number
  loss: number
}
const SUSPECTS = 4
const MOST = 3

export async function findMoments(match: Match): Promise<Moment[]> {
  const { log, me } = match.game
  const suspects = log
    .map((move, index) => ({ ...move, index }))
    .filter(({ c, p, index, drop }) => c === me && p && index > 3 && (drop ?? 0) > 0.06)
    .sort((a, b) => b.drop! - a.drop!)
    .slice(0, SUSPECTS)
  const found: Moment[] = []
  for (const { index, p } of suspects) {
    const moment = await examine(match, index, p!)
    if (moment) found.push(moment)
  }
  return found
    .sort((a, b) => b.loss - a.loss)
    .slice(0, MOST)
    .sort((a, b) => a.index - b.index)
}

async function examine(match: Match, index: number, played: Point): Promise<Moment | null> {
  const { game } = match
  const board = game.at(index)
  const { point: best, win: top, candidates } = await match.think(game.me, DEEP, 1100, board)
  const after = board.copy()
  if (!best || best === played || !after.play({ color: game.me, point: played }).ok) return null
  const answer = await match.think(game.rival, DEEP, 800, after)
  const loss = top - (1 - answer.win)
  if (loss <= 0.1) return null
  const others = candidates.filter(({ visits }) => visits > candidates[0]!.visits * 0.3)
  return { index, played, best, others: others.map(({ point }) => point), top, loss }
}
