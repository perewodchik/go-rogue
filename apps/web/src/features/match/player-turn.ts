// Ход человека: камень, пас или помощь.
import type { Point } from '@tropa/go'
import { i18n } from '@tropa/i18n'
import { askCoach, knock } from '../../model/index.ts'
import { note } from '../../platform/index.ts'
import { advise } from './advice.ts'
import { explainMove } from './explain-move.ts'
import { urgentMove } from './first-capture.ts'
import { lineOf } from './lines.ts'
import type { Match } from './match.ts'

/** Один ответ человека. Ход переходит к сопернику только после камня или паса. */
export async function playerTurn(match: Match): Promise<void> {
  match.pressed = null
  match.draw()
  const point = await match.askPoint()
  if (match.isOver) return
  switch (match.pressed as Match['pressed']) {
    case 'sand':
      return takeBack(match)
    case 'tea':
      return serveTea(match)
    case 'fan':
      return estimate(match)
    case 'pass':
      return pass(match)
  }
  if (point && !match.table.at(point)) await place(match, point)
}

function hush(match: Match): void {
  match.say = match.tip = ''
  match.resigning = false
}

function pass(match: Match): void {
  const { game } = match
  note('pass')
  game.pass(game.me)
  match.showBoard()
  hush(match)
  game.save()
}

async function place(match: Match, point: Point): Promise<void> {
  const { game, table } = match
  const { t } = i18n.now
  const refusal = game.board.refusal(game.me, point)
  if (refusal) {
    note('refuse', { point, why: refusal })
    match.tip =
      refusal === 'ko'
        ? t('Это ко: сразу брать обратно нельзя. Сходите в другое место.')
        : t('Сюда нельзя: у камня не будет дыханий.')
    knock(0.2)
    return
  }
  table.marks([])
  hush(match)
  const captured = await match.put(point, game.me)
  if (captured) {
    match.say = lineOf(match.rival, 'captured')
    if (game.terms.first) match.ending = 'first'
  }
  if (!match.isOver) game.turn = game.rival
}

/** Песок: назад до своего хода. */
function takeBack(match: Match): void {
  const { game } = match
  game.takeBack()
  game.help!.sand!--
  note('help', { kind: 'sand', left: game.help!.sand })
  match.showBoard()
  hush(match)
  match.say = lineOf(match.rival, 'undo')
  game.save()
}

/** Чай: показать ход. */
async function serveTea(match: Match): Promise<void> {
  const { game, table } = match
  const { t } = i18n.now
  const key = game.board.grid.cells.join('')
  if (match.advice?.key !== key) {
    match.tip = t('Чай остывает. Думаем…')
    match.draw(true)
    const urgent = game.terms.first ? urgentMove(game.board, game.me) : null
    const point = urgent ?? (await advise(match, game.me, 1700)).point
    if (match.isOver) return
    game.help!.tea!--
    note('help', { kind: 'tea', left: game.help!.tea, point })
    match.advice = { key, point, text: point ? explainMove(game.board, point, game.me) : '' }
    game.save()
  }
  const { point, text } = match.advice!
  match.tip = point
    ? t('Попробуйте сюда. {why}', { why: text })
    : t('Больших ходов не осталось. Можно пасовать.')
  if (point) table.marks([{ point, kind: 'ring' }])
}

/** Веер: прикинуть счёт. */
async function estimate(match: Match): Promise<void> {
  const { game } = match
  const { t } = i18n.now
  if (game.board.moves < game.board.size * 1.4 && !game.terms.start) {
    match.tip = t('Пока рано считать: границ ещё нет.')
    return
  }
  game.help!.fan!--
  const lead = await leadOf(match)
  note('help', { kind: 'fan', left: game.help!.fan, lead: Math.round(lead) })
  match.tip = leadText(lead)
  game.save()
}
/** На сколько очков впереди человек. Сейчас его ход. */
async function leadOf(match: Match): Promise<number> {
  const { me, board, komi } = match.game
  const seen = await askCoach([{ board, color: me, komi }], 300, match.signal)
  match.signal.throwIfAborted()
  if (seen) return seen[0]!.lead
  const engine = await match.engine
  const one = await engine.settle(board, 'B', 220, match.signal)
  const two = await engine.settle(board, 'W', 220, match.signal)
  match.signal.throwIfAborted()
  const black = (one.black - one.white + two.black - two.white) / 2 - komi
  return me === 'B' ? black : -black
}
function leadText(lead: number): string {
  const { t } = i18n.now
  const n = Math.round(Math.abs(lead))
  if (n < 4) return t('Сейчас почти поровну.')
  return lead > 0
    ? t(
        'Вы впереди примерно на {n} очко.|Вы впереди примерно на {n} очка.|Вы впереди примерно на {n} очков.',
        { n },
      )
    : t(
        'Соперник впереди примерно на {n} очко.|Соперник впереди примерно на {n} очка.|Соперник впереди примерно на {n} очков.',
        { n },
      )
}
