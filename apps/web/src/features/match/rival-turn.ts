// Ход соперника: подумать, решить, не пора ли пасовать или сдаться, поставить камень и что-нибудь сказать.
import type { LineEvent } from '@tropa/content'
import { DEEP, type EngineMove, type Style, STYLES, type StyleId } from '@tropa/engine'
import type { Board, Point } from '@tropa/go'
import { i18n } from '@tropa/i18n'
import { getSaved } from '../../model/index.ts'
import { urgentMove } from './first-capture.ts'
import { lineOf } from './lines.ts'
import type { Match } from './match.ts'
import { threatens } from './near.ts'
import { nameOf } from './texts.ts'

/** Нао растёт вместе с человеком: чем больше у того побед, тем дальше смотрит. */
export function styleOf(rival: string): Style {
  const style = STYLES[rival as StyleId] ?? STYLES.nao
  if (rival !== 'nao') return style
  const wins = Object.values(getSaved().beat).reduce((sum, record) => sum + record.w, 0)
  return { ...style, visits: 260 + 90 * wins }
}

export async function rivalTurn(match: Match, style: Style): Promise<void> {
  const { game, desk } = match
  match.draw()
  const start = performance.now()
  let move = await consider(match, style)
  if (match.isOver) return
  rememberChance(match, move)
  // Над трудным ходом думает дольше.
  const doubt = doubtOf(move)
  await desk.sleep(Math.max(0, 420 + doubt * 500 - (performance.now() - start)))
  if (match.isOver) return
  if (move.point) {
    const second = await lookForPass(match)
    if (match.isOver) return
    if (second) move = second === 'pass' ? { ...move, point: null } : second
  }
  if (!move.point) return pass(match)
  const { board, terms } = game
  if (move.win < 0.04 && board.moves > board.size * 3.3 && !terms.first && terms.rival !== 'mika') {
    match.ending = 'resign'
    return
  }
  await place(match, move.point, move.win, doubt)
}

/** Насколько второй ход похож на первый: 1 значит, что выбрать трудно. */
const doubtOf = ({ candidates: [first, second] }: EngineMove): number =>
  second ? second.visits / Math.max(1, first!.visits) : 0

/** Сколько миллисекунд соперник думает самое большее. */
export const timeToThink = (size: number): number => (size > 9 ? 2400 : 1400)

async function consider(match: Match, style: Style): Promise<EngineMove> {
  const { board, rival, terms } = match.game
  const urgent = terms.first ? urgentMove(board, rival) : null
  if (urgent && Math.random() < 0.88) return { point: urgent, win: 0.5, candidates: [] }
  return match.think(rival, style, timeToThink(board.size))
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
async function lookForPass(match: Match): Promise<'pass' | EngineMove | null> {
  const { game } = match
  const { board, terms, rival, me } = game
  if (terms.first) return null
  const isLate = board.moves + (terms.start ? 12 : 0) > board.size * 3.7
  if (!board.passes && !(isLate && (await (await match.engine).calm(board)))) return null
  const best = await match.think(rival, DEEP, 420)
  const skipped = board.copy()
  skipped.play({ color: rival, point: null })
  const idle = await match.think(me, DEEP, 420, skipped)
  return !best.point || best.win - (1 - idle.win) < 0.08 ? 'pass' : best
}

function pass(match: Match): void {
  const { game } = match
  game.board.play({ color: game.rival, point: null })
  game.add(game.rival, null)
  match.showBoard()
  game.turn = game.me
  match.resigning = false
  match.say = ''
  game.save()
  if (game.board.passes < 2)
    match.tip = i18n.now.t('{foe} пасует. Если выгодных ходов нет, пасуйте тоже.', {
      foe: nameOf(match.rival),
    })
}

async function place(match: Match, point: Point, win: number, doubt: number): Promise<void> {
  const { game, table } = match
  const before = game.board.copy()
  table.marks([])
  const captured = await match.put(point, game.rival)
  if (captured && game.terms.first) {
    match.say = lineOf(match.rival, 'capture')
    match.ending = 'first'
    return
  }
  const event = captured ? 'capture' : eventOf(match, before, point, win, doubt)
  if (event && (captured || Math.random() < 0.55)) match.say = lineOf(match.rival, event)
  game.turn = game.me
}

/** О чём сказать после хода. Чаще всего не о чем. */
function eventOf(
  { game: { board, me, rival } }: Match,
  before: Board,
  point: Point,
  win: number,
  doubt: number,
): LineEvent | null {
  if (threatens(board, point, me)) return 'atari'
  if (threatens(before, point, rival) && board.liberties(point).length > 1) return 'saved'
  if (doubt > 0.7 && Math.random() < 0.12) return 'think'
  if (Math.random() >= 0.06) return null
  if (win > 0.65) return 'lead'
  return win < 0.35 ? 'behind' : null
}
