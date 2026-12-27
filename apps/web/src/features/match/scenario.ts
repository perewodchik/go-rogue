// Партия от приветствия до итога.
import { wholeBoard } from '@tropa/board'
import type { Score } from '@tropa/go'
import { i18n } from '@tropa/i18n'
import { duelRecord, getSaved, saveOpenGame, setDuelRecord } from '../../model/index.ts'
import { note } from '../../platform/index.ts'
import { handTurn, selfTurn } from './control.ts'
import { countTogether } from './count.tsx'
import { finishMatch } from './finish.ts'
import { lineOf } from './lines.ts'
import type { Match } from './match.ts'
import { playerTurn } from './player-turn.ts'
import { showResult } from './result.tsx'
import { rivalTurn } from './rival-turn.ts'

export async function playMatch(match: Match): Promise<void> {
  const { id, simulated } = match.game.terms
  if (!simulated) setDuelRecord(id, duelRecord(getSaved(), id))
  tellStart(match)
  sitDown(match)
  const score = await play(match)
  if (!simulated) saveOpenGame(match.game.terms.seat, null)
  await showResult(match, finishMatch(match, score))
}

function tellStart(match: Match): void {
  const { rival, game } = match
  const { terms, me, komi, handicap, board, log } = game
  note('match', { foe: rival, id: terms.id, size: board.size, me, komi, handicap, moves: log.length })
  match.desk.signal.addEventListener('abort', () => {
    if (!match.ending) note('leave', { foe: rival, count: log.length })
  })
}

function sitDown(match: Match): void {
  const { game, table } = match
  const { t } = i18n.now
  if (game.log.length) match.tip = t('Продолжаем с хода {k}.', { k: game.log.length + 1 })
  else match.say = lineOf(match.rival, game.handicap && game.me === 'B' ? 'handicap' : 'greet') || t('Прошу.')
  table.setView(wholeBoard(game.board.size))
  match.showBoard()
  table.seats(game.me)
}

/** Играет до конца. Возвращает счёт, если дошло до подсчёта. */
async function play(match: Match): Promise<Score | null> {
  while (!match.isOver) {
    const score = await match.takeTurn(() => nextTurn(match))
    if (!score) continue
    match.ending = 'count'
    return score
  }
  return null
}
async function nextTurn(match: Match): Promise<Score | null> {
  const { game, options } = match
  if (game.board.passes >= 2) {
    const score = await countTogether(match)
    if (!score) playOn(match)
    return score
  }
  if (game.turn === game.me) await (options.me === 'hand' ? playerTurn(match) : selfTurn(match))
  else await (options.foe === 'hand' ? handTurn(match) : rivalTurn(match))
  return null
}
function playOn(match: Match): void {
  match.game.board.grid.passes = 0
  match.game.turn = match.game.me
  note('resume')
  match.tip = i18n.now.t('Играем дальше. Ваш ход.')
  match.say = ''
}
