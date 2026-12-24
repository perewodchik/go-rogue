// Строка между игроками: чей ход и о чём договариваются.
import type { Translator } from '@tropa/i18n'
import type { GameShot } from '../core/OgsGame.ts'
import { nameOf } from '../core/record.ts'
import type { SessionState } from './LiveSession.ts'

export const isMyTurn = ({ me, turn, phase }: GameShot): boolean => phase === 'play' && me === turn
/** Пока сделано меньше двух ходов, партию можно отменить. */
export const isEarly = ({ moves }: GameShot): boolean => moves.length < 2
/** Просит соперник, а не мы. */
export const isAskedUndo = ({ undo, phase, me, data }: GameShot): boolean => {
  const { black, white } = data.players
  const myId = me === 'B' ? black.id : white.id
  return phase === 'play' && !!me && !!undo && undo.requested_by !== myId
}

export function statusText(
  shot: GameShot,
  state: SessionState,
  isLinked: boolean,
  { t }: Translator,
): string {
  const { me, phase, undo, data, turn } = shot
  if (state.flash) return state.flash
  if (!isLinked) return t('Связь пропала. Подключаюсь снова…')
  if (undo && phase === 'play')
    return isAskedUndo(shot) ? t('Соперник просит вернуть ход.') : t('Просьба вернуть ход отправлена.')
  if (phase === 'stone removal')
    return me
      ? t('Крестиком отмечены мёртвые камни. Если не так, нажмите на группу.')
      : t('Игроки договариваются о мёртвых камнях.')
  if (!me) return t('Вы смотрите партию.')
  if (state.isResigning)
    return isEarly(shot) ? t('Отменить партию? Пока это можно.') : t('Сдаться? Партия закончится сразу.')
  if (state.isSent) return t('Ход отправлен…')
  return isMyTurn(shot) ? t('Ваш ход.') : t('Ходит {foe}.', { foe: nameOf(data, turn) })
}
