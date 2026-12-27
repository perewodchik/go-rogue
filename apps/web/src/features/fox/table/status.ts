// Строка между игроками: чей ход, о чём договариваются, на связи ли все.
import { otherColor } from '@tropa/go'
import type { Translator } from '@tropa/i18n'
import type { FoxCount, FoxGame } from '@tropa/protocol'
import { clockText } from '../../../table/index.ts'
import type { TableState } from './table-state.ts'

export const foeOf = ({ players, me }: FoxGame): string => players[otherColor(me)].name
export const isMyTurn = ({ phase, turn, me, busy, count, paused }: FoxGame): boolean =>
  phase === 'play' && turn === me && !busy && !count && !paused
/** О чём можно попросить сейчас: просьбу принимают и в чужой ход. */
export const canAsk = ({ phase, busy, count, paused, ask, plea }: FoxGame): boolean =>
  phase === 'play' && !busy && !count && !paused && !ask && !plea
/** Такую партию Fox ещё не засчитает. */
export const isEarly = ({ moves, valid }: FoxGame): boolean => moves.length < valid

/** Обычная строка: чей ход. */
export const usualText = (game: FoxGame, { t }: Translator): string =>
  game.turn === game.me ? t('Ваш ход.') : t('Ходит {foe}.', { foe: foeOf(game) })

export interface Links {
  /** Со своим сервером. */
  own: boolean
  /** Нашего сервера с Fox. */
  fox: boolean
}

/** now: время по часам сервера. */
export function statusText(
  game: FoxGame,
  { flash, isResigning }: TableState,
  links: Links,
  now: number,
  i18n: Translator,
): string {
  const { t } = i18n
  const { count, busy, paused, away, plea, ask, turn, me, moves } = game
  const foe = foeOf(game)
  if (!links.own) return t('Связь пропала. Подключаюсь снова…')
  if (!links.fox) return t('Связь с Fox пропала. Подключаемся снова…')
  if (flash) return flash
  if (count) return countText(count, i18n)
  if (isResigning)
    return isEarly(game)
      ? t('Выйти из партии? Пока ходов мало, Fox её не засчитает.')
      : t('Сдаться? Партия закончится сразу.')
  if (plea) return plea === 'undo' ? t('Соперник просит вернуть ход.') : t('Соперник предлагает ничью.')
  if (paused) return t('Fox остановил часы. Подождите немного.')
  if (away)
    return t('{foe} не на связи. Fox ждёт ещё {time}.', {
      foe,
      time: clockText(Math.max(0, away - now) / 1000),
    })
  if (ask)
    return ask === 'undo' ? t('Просьба вернуть ход отправлена.') : t('Вы предложили ничью. Ждём соперника.')
  if (busy === 'ask' || busy === 'reply') return t('Ждём ответа Fox…')
  if (busy) return t('Ход отправлен…')
  if (turn !== me) return usualText(game, i18n)
  const last = moves.at(-1)
  return last && !last.p ? t('{foe} пасует. Ваш пас закончит партию.', { foe }) : usualText(game, i18n)
}

function countText({ stage, winner }: FoxCount, { t }: Translator): string {
  switch (stage) {
    case 'asked':
      return t('Вы предложили посчитать. Ждём соперника.')
    case 'request':
      return t('Соперник предлагает закончить и посчитать очки.')
    case 'wait':
      return t('Fox считает очки…')
    case 'agreed':
      return t('Ждём согласия соперника.')
    case 'offer':
      if (!winner) return t('Fox посчитал: ничья. Согласны?')
      return winner === 'B'
        ? t('Fox посчитал: выигрывают чёрные. Согласны?')
        : t('Fox посчитал: выигрывают белые. Согласны?')
  }
}
