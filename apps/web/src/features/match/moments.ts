// Поиск важных мест: не больше трёх ходов, где партия заметно изменилась.
import type { Point } from '@tropa/go'
import { askCoach } from '../../model/index.ts'
import { type Advised, advise, lostBy } from './advice.ts'
import type { Match } from './match.ts'

export interface Moment {
  /** Какой это ход, считая с нуля. */
  index: number
  played: Point
  best: Point
  /** Другие хорошие ходы. */
  others: Point[]
  /** Как стояла партия до хода и сколько он потерял. */
  before: Advised
  loss: number
}
const SUSPECTS = 4
const MOST = 3

/** Сколько вариантов на каждый ход партии, чтобы заметить подозрительные. */
const GLANCE = 60

export async function findMoments(match: Match): Promise<Moment[]> {
  const seen = await dropsOf(match)
  const drops = seen ?? match.game.log.map(({ drop }) => drop ?? 0)
  const suspects = match.game.log
    .map(({ c, p }, index) => ({ c, p, index, drop: drops[index]! }))
    .filter(({ c, p, index, drop }) => c === match.game.me && p && index > 3 && drop > 0.06)
    .sort((a, b) => b.drop - a.drop)
    .slice(0, SUSPECTS)
  const found: Moment[] = []
  const look = async ({ index, p }: (typeof suspects)[number]) => {
    const moment = await examine(match, index, p!)
    if (moment) found.push(moment)
  }
  // Сильная программа думает о нескольких позициях сразу, свой движок об одной.
  if (seen) await Promise.all(suspects.map(look))
  else for (const suspect of suspects) await look(suspect)
  return found
    .sort((a, b) => b.loss - a.loss)
    .slice(0, MOST)
    .sort((a, b) => a.index - b.index)
}

/** Сильная программа просматривает партию целиком. null: её нет, помним только то, что видел соперник. */
async function dropsOf({ game, signal }: Match): Promise<number[] | null> {
  const { log, komi } = game
  const questions = log.map(({ c }, index) => ({ board: game.at(index), color: c, komi }))
  const seen = await askCoach(questions, GLANCE, signal)
  signal.throwIfAborted()
  return (
    seen && log.map(({ c }, i) => (seen[i + 1] && log[i + 1]!.c !== c ? lostBy(seen[i]!, seen[i + 1]!) : 0))
  )
}

async function examine(match: Match, index: number, played: Point): Promise<Moment | null> {
  const { game } = match
  const board = game.at(index)
  const before = await advise(match, game.me, 1100, board)
  const { point: best, candidates } = before
  const after = board.copy()
  if (!best || best === played || !after.play({ color: game.me, point: played }).ok) return null
  const loss = lostBy(before, await advise(match, game.rival, 800, after))
  if (loss <= 0.1) return null
  const others = candidates.filter(({ visits }) => visits > candidates[0]!.visits * 0.3)
  return { index, played, best, others: others.map(({ point }) => point), before, loss }
}
