// Как соперник решает, куда ходить: подумать, проверить, не пора ли пасовать или сдаться.
import { DEEP, type EngineMove, type Style } from '@tropa/engine'
import { type Color, otherColor } from '@tropa/go'
import type { Decision, Why } from '../../table/index.ts'
import { urgentMove } from './first-capture.ts'
import type { Match } from './match.ts'
import { timeToThink } from './style.ts'

interface Decided extends Decision {
  /** Насколько второй ход похож на первый: 1 значит, что выбрать трудно. */
  doubt: number
}
interface Thought {
  move: EngineMove
  why: Why
}

export async function decide(match: Match, color: Color, style: Style): Promise<Decided> {
  const { game, options } = match
  const start = performance.now()
  const thought = await consider(match, color, style)
  const ms = performance.now() - start
  const doubt = doubtOf(thought.move)
  if (color === game.rival) rememberChance(match, thought.move)
  // Над трудным ходом думает дольше.
  if (options.ms === null) await match.sleep(Math.max(0, 420 + doubt * 500 - ms))
  const late = thought.move.point ? await lookForPass(match, color) : null
  const { move, why } = late ?? thought
  const { point, win, visits, candidates } = move
  const gain = late ? { gain: late.gain } : {}
  const decision = {
    move: game.log.length + 1,
    color,
    point,
    win,
    why,
    ms,
    visits,
    candidates,
    ...gain,
    doubt,
  }
  return isHopeless(match, decision) ? { ...decision, why: 'resign' } : decision
}

const doubtOf = ({ candidates: [first, second] }: EngineMove): number =>
  second ? second.visits / Math.max(1, first!.visits) : 0

async function consider(match: Match, color: Color, style: Style): Promise<Thought> {
  const { board, terms } = match.game
  const urgent = terms.first ? urgentMove(board, color) : null
  if (urgent && Math.random() < 0.88)
    return { move: { point: urgent, win: 0.5, visits: 0, candidates: [] }, why: 'urgent' }
  const move = await match.think(color, style, match.options.ms ?? timeToThink(board.size))
  return { move, why: whyOf(move) }
}
function whyOf({ point, visits, candidates }: EngineMove): Why {
  if (!point) return 'pass'
  if (!visits) return 'corner'
  return point === candidates[0]?.point ? 'best' : 'slack'
}

/** Записывает, как изменился шанс человека после его хода: по этому ищем важные места. */
function rememberChance({ game }: Match, move: EngineMove): void {
  const mine = 1 - move.win
  const previous = game.log.at(-1)
  if (previous?.c === game.me && !game.terms.first) {
    previous.drop = game.chance - mine
    previous.w = mine
  }
  game.chance = mine
}

/** Пасовать можно, только если лишний ход уже ничего не даёт. null: ещё рано об этом думать. */
async function lookForPass(match: Match, color: Color): Promise<(Thought & { gain: number }) | null> {
  const { board, terms } = match.game
  if (terms.first) return null
  const isLate = board.moves + (terms.start ? 12 : 0) > board.size * 3.7
  if (!board.passes && !(isLate && (await (await match.engine).calm(board, undefined, match.signal))))
    return null
  const best = await match.think(color, DEEP, 420)
  const skipped = board.copy()
  skipped.play({ color, point: null })
  const idle = await match.think(otherColor(color), DEEP, 420, skipped)
  const gain = best.win - (1 - idle.win)
  if (best.point && gain >= 0.08) return { move: best, why: 'late', gain }
  return { move: { ...best, point: null }, why: 'pass', gain }
}

/** Мика не сдаётся никогда. */
function isHopeless({ game }: Match, { color, point, win }: Decision): boolean {
  const { board, terms, rival } = game
  if (color !== rival || !point || terms.first || terms.rival === 'mika') return false
  return win < 0.04 && board.moves > board.size * 3.3
}
