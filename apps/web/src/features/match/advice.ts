// Советы человеку: чай, веер и разбор. Сильная программа, а без неё свой движок.
import { DEEP, type EngineMove } from '@tropa/engine'
import type { Board, Color } from '@tropa/go'
import { askCoach, type CoachMove } from '../../model/index.ts'
import type { Match } from './match.ts'

/** lead есть только у сильной программы. */
export type Advised = EngineMove & Partial<Pick<CoachMove, 'lead'>>

const VISITS = 300
/** Столько очков весят как весь шанс на победу: потеря 2,5 очка это 0,1. */
const POINTS = 25

/** ms: сколько думать своему движку, если сильной программы нет. */
export async function advise(
  match: Match,
  color: Color,
  ms: number,
  board: Board = match.game.board,
  visits = VISITS,
): Promise<Advised> {
  const answers = await askCoach([{ board, color, komi: match.game.komi }], visits, match.signal)
  match.signal.throwIfAborted()
  return answers?.[0] ?? match.think(color, DEEP, ms, board)
}

/** Сколько потеряно: best это место до хода, answer то же место после хода глазами соперника. */
export function lostBy(best: Advised, answer: Advised): number {
  if (best.lead !== undefined && answer.lead !== undefined) return (best.lead + answer.lead) / POINTS
  return best.win - (1 - answer.win)
}
