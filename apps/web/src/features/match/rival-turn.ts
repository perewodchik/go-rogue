// Ход соперника: решить, поставить камень и что-нибудь сказать.
import type { LineEvent } from '@tropa/content'
import type { Board, Point } from '@tropa/go'
import { i18n } from '@tropa/i18n'
import { note } from '../../platform/index.ts'
import { decide } from './decide.ts'
import { lineOf } from './lines.ts'
import type { Match } from './match.ts'
import { threatens } from './near.ts'
import { nameOf } from './texts.ts'

export async function rivalTurn(match: Match): Promise<void> {
  match.draw()
  const { doubt, ...decision } = await decide(match, match.game.rival, match.style)
  await match.tell(decision)
  const { why, point, win } = decision
  const { rival: color } = match.game
  note('reply', { point, color, resign: why === 'resign' || undefined })
  if (why === 'resign') match.ending = 'resign'
  else if (point) await place(match, point, win, doubt)
  else pass(match)
}

function pass(match: Match): void {
  const { game } = match
  game.pass(game.rival)
  match.showBoard()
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
