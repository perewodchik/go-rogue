// Партия от приветствия до итога.
import { wholeBoard } from '@tropa/board'
import { i18n } from '@tropa/i18n'
import { duelRecord, getSaved, saveOpenGame, setDuelRecord } from '../../model/index.ts'
import { countTogether } from './count.tsx'
import { finishMatch } from './finish.ts'
import { lineOf } from './lines.ts'
import type { Match } from './match.ts'
import { playerTurn } from './player-turn.ts'
import { showResult } from './result.tsx'
import { rivalTurn, styleOf } from './rival-turn.ts'

export async function playMatch(match: Match): Promise<void> {
  const { id } = match.game.terms
  setDuelRecord(id, duelRecord(getSaved(), id))
  sitDown(match)
  const score = await play(match)
  saveOpenGame(id, null)
  await showResult(match, finishMatch(match, score))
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
async function play(match: Match) {
  const { game } = match
  const style = styleOf(match.rival)
  while (!match.isOver) {
    if (game.board.passes >= 2) {
      const score = await countTogether(match)
      if (score) {
        match.ending = 'count'
        return score
      }
      playOn(match)
    } else if (game.turn === game.me) await playerTurn(match)
    else await rivalTurn(match, style)
  }
  return null
}
function playOn(match: Match): void {
  match.game.board.grid.passes = 0
  match.game.turn = match.game.me
  match.tip = i18n.now.t('Играем дальше. Ваш ход.')
  match.say = ''
}
