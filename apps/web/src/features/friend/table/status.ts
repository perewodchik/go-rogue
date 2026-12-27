// Строка между игроками: чей ход и о чём договариваются.
import { otherColor } from '@tropa/go'
import { type Translator } from '@tropa/i18n'
import type { GameView } from '@tropa/protocol'
import { seatName } from '../../../model/index.ts'
import type { SessionState } from './session-state.ts'

export const foeOf = ({ you, players }: GameView) => players[otherColor(you ?? 'B')]
export const isMyTurn = ({ phase, you, turn }: GameView): boolean => phase === 'play' && you === turn
/** Пока сделано меньше двух ходов, партию можно отменить. */
export const isEarly = ({ moves }: GameView): boolean => moves.length < 2

/** Обычная строка: чей ход. */
export function usualText(game: GameView, { t }: Translator): string {
  if (!game.you) return t('Вы смотрите партию.')
  return isMyTurn(game) ? t('Ваш ход.') : t('Ходит {foe}.', { foe: seatName(foeOf(game)) })
}
export function statusText(state: SessionState, i18n: Translator): string {
  const { t } = i18n
  const { game, flash, isLinked, isResigning } = state
  const { phase, undo, you } = game
  if (flash) return flash
  if (!isLinked) return t('Связь пропала. Подключаюсь снова…')
  if (phase === 'score') return countText(game, i18n)
  if (undo) {
    if (undo.by === you) return t('Просьба вернуть ход отправлена.')
    return you ? t('Соперник просит вернуть ход.') : t('Игроки обсуждают возврат хода.')
  }
  if (isResigning)
    return isEarly(game) ? t('Отменить партию? Пока это можно.') : t('Сдаться? Партия закончится сразу.')
  const foe = foeOf(game)
  return you && !isMyTurn(game) && isEarly(game) && !foe?.on
    ? t('Ждём, пока {foe} вернётся за доску.', { foe: seatName(foe) })
    : usualText(game, i18n)
}

function countText(game: GameView, { t }: Translator): string {
  const { you, agreed, dead } = game
  if (!you) return t('Игроки договариваются о мёртвых камнях.')
  if (agreed[you]) return t('Ждём согласия соперника.')
  if (agreed[otherColor(you)])
    return t('{foe} подтверждает отметки. Проверьте и вы.', { foe: seatName(foeOf(game)) })
  return dead.length
    ? t('Крестиком отмечены мёртвые камни. Если не так, нажмите на группу.')
    : t('Мёртвых камней нет. Если это не так, нажмите на группу.')
}
