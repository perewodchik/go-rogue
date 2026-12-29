// Партия по ссылке для общего стола.
import { otherColor } from '@tropa/go'
import { type Translator, useI18n } from '@tropa/i18n'
import type { GameView } from '@tropa/protocol'
import { useMemo } from 'react'
import { useStore } from 'zustand'
import { seatName } from '../../../model/index.ts'
import {
  boardOf,
  type StageAction,
  type StageAsk,
  type StageChat,
  type StageGame,
  studyOfServed,
} from '../../../table/index.ts'
import { briefTerms, termsText } from '../game-terms.ts'
import type { FriendSession } from './FriendSession.ts'
import { EndKeys, type EndKeysProps, Outcome } from './Outcome.tsx'
import type { SessionState } from './session-state.ts'
import { useSides } from './sides.tsx'
import { isEarly, isMyTurn, statusText, usualText } from './status.ts'

export function useStageGame(ends: EndKeysProps): StageGame {
  const { session, isCalled } = ends
  const i18n = useI18n()
  const { t } = i18n
  const state = useStore(session.state)
  const { game, drift, isBusy } = state
  const { you, moves, phase, watching, clock } = game
  const sideOf = useSides(game, drift)
  const board = useMemo(() => boardOf(game), [game])
  const title = t('С другом по ссылке')
  const study = useMemo(() => studyOfServed(game, title), [game, title])
  const isOver = phase === 'end'
  const terms = termsText({ ...game, clock: clock?.kind ?? 'none' }, i18n)
  const watchers = watching ? t('Смотрят: {n}', { n: watching }) : ''
  const words = isOver ? '' : statusText(state, i18n)
  const usual = isOver ? '' : usualText(game, i18n)
  const count = isOver ? '' : t('Ход {k}', { k: moves.length + 1 })
  return {
    title,
    study,
    brief: [count, ...briefTerms(game, i18n), watchers].filter(Boolean).join(' · '),
    terms: [...terms, watchers].filter(Boolean),
    moves: moves.length,
    foe: sideOf(otherColor(you ?? 'B')),
    me: sideOf(you ?? 'B'),
    status: usual,
    news: words === usual ? '' : words,
    turn:
      you && isMyTurn(game) && !isBusy
        ? { color: you, refuses: (point) => !!board.refusal(you, point) }
        : null,
    isBoardFree: phase === 'score',
    actions: you ? actionsOf(session, i18n) : [],
    ask: you ? askOf(session, i18n) : null,
    chat: you ? chatOf(session, i18n) : null,
    talk: isOver
      ? {
          key: `end-${isCalled}`,
          hasFoe: game.result?.by === 'score',
          words: <Outcome game={game} isCalled={isCalled} />,
          keys: <EndKeys {...ends} />,
        }
      : null,
  }
}

const isAsked = ({ game: { undo, you } }: SessionState) => !!undo && undo.by === otherColor(you!)

/** Партия ждёт ответа: про мёртвые камни, возврат хода или сдачу. */
function askOf(session: FriendSession, { t }: Translator): StageAsk | null {
  const state = session.state.getState()
  const { game, isBusy, isResigning } = state
  const act = (type: Parameters<FriendSession['act']>[0]) => () => void session.act(type)
  if (game.phase === 'score')
    return {
      ...{ yes: t('Согласиться'), no: t('Играть дальше'), isBusy, isAnswered: game.agreed[game.you!] },
      onYes: act('agree'),
      onNo: act('resume'),
    }
  if (game.phase !== 'play') return null
  if (isAsked(state))
    return {
      ...{ yes: t('Вернуть ход'), no: t('Не возвращать'), isBusy },
      onYes: act('undo-yes'),
      onNo: act('undo-no'),
    }
  if (!isResigning) return null
  const early = isEarly(game)
  return {
    ...{ yes: early ? t('Отменить партию') : t('Сдаться'), no: t('Играть дальше'), isBusy },
    onYes: act(early ? 'cancel' : 'resign'),
    onNo: () => session.askResign(false),
  }
}

function actionsOf(session: FriendSession, { t }: Translator): StageAction[] {
  const { game, isBusy } = session.state.getState()
  const early = isEarly(game)
  const isMine = !!game.undo && game.undo.by === game.you
  return [
    {
      ...{ id: 'undo', icon: 'undo', place: 'row' },
      label: isMine ? t('Не просить') : t('Вернуть'),
      about: t('Попросить вернуть ход'),
      disabled: isBusy || (!isMine && !game.canUndo),
      press: () => void session.act(isMine ? 'undo-no' : 'undo'),
    },
    {
      ...{ id: 'pass', icon: 'pass', label: t('Пас'), about: t('Пропустить ход'), place: 'row' },
      question: t('Пропустить ход?'),
      disabled: isBusy || !isMyTurn(game),
      press: () => void session.act('pass'),
    },
    {
      ...{ id: 'resign', icon: 'resign', place: 'menu', isGrave: true, disabled: isBusy },
      label: early ? t('Отменить партию') : t('Сдаться'),
      about: early ? t('Пока сделано меньше двух ходов') : t('Партия запишется как поражение'),
      press: () => session.askResign(true),
    },
  ]
}

const TIME: Intl.DateTimeFormatOptions = { hour: '2-digit', minute: '2-digit' }
function chatOf(session: FriendSession, { t, lang }: Translator): StageChat {
  const { talk, you, players } = session.game as GameView
  return {
    letters: talk.map(({ c, t: text, at }, i) => ({
      id: `${at}-${i}`,
      isMine: c === you,
      author: c === you ? t('Вы') : seatName(players[c]),
      text,
      at: new Date(at).toLocaleTimeString(lang, TIME),
    })),
    send: (text) => session.talk(text),
  }
}
