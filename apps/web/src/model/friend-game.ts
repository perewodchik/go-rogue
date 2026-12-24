// Партия с человеком, которую ведёт свой сервер: как её назвать и записать.
import { otherColor } from '@tropa/go'
import { i18n } from '@tropa/i18n'
import type { GameView, Seat } from '@tropa/protocol'
import { addGame, findGame } from './archive.ts'
import { resultMessage } from './game-result.ts'
import { getSaved } from './saved/store.ts'

export function seatName(seat: Seat | null | undefined): string {
  if (!seat) return ''
  return seat.kind === 'gone' ? i18n.now.t('Аккаунт удалён') : seat.name || i18n.now.t('Гость')
}

/** Записывает законченную партию к себе. Чужую и уже записанную пропускает. */
export function rememberGame({ id, you, n, komi, setup, moves, players, result, ended }: GameView): void {
  if (!you || !result || result.by === 'cancel' || findGame(getSaved(), id)) return
  const foe = players[otherColor(you)]!
  addGame({
    id,
    kind: foe.kind === 'user' ? 'friend' : 'guest',
    who: foe.name,
    face: foe.face,
    won: result.winner ? result.winner === you : null,
    sum: resultMessage(result, you, seatName(foe)),
    result,
    n,
    me: you,
    at: ended,
    rec: { komi, me: you, setup, log: moves.map(({ c, p }) => [c, p]) },
  })
}
