// Партия на OGS для общего стола.
import { type Color, otherColor } from '@tropa/go'
import { type Translator, useI18n } from '@tropa/i18n'
import { Button } from '@tropa/ui'
import { useEffect, useMemo, useState } from 'react'
import { useStore } from 'zustand'
import { rankText } from '../../../model/index.ts'
import {
  clockText,
  type StageAction,
  type StageAsk,
  type StageChat,
  type StageClock,
  type StageGame,
  StageKeys,
  type StageSide,
  StageWords,
  type Study,
  studyOf,
} from '../../../table/index.ts'
import { timeLeft } from '../core/clock.ts'
import { ogsNow } from '../core/link.ts'
import type { GameShot } from '../core/OgsGame.ts'
import { boardAfter, colorAt, setupOf } from '../core/position.ts'
import { gameAddress } from '../core/record.ts'
import { useOgs } from '../core/session.ts'
import type { LiveSession } from './LiveSession.ts'
import { Over, OverKeys } from './Over.tsx'
import { myId } from './talk.ts'
import { isAskedUndo, isEarly, isMyTurn, statusText, usualText } from './status.ts'

const HURRY = 10
const TICK = 200
/** Время по часам OGS, пока стол на экране. */
function useNow(): number {
  const [now, setNow] = useState(ogsNow)
  useEffect(() => {
    const timer = setInterval(() => setNow(ogsNow()), TICK)
    return () => clearInterval(timer)
  }, [])
  return now
}

const EMPTY = { brief: '', terms: [], moves: 0, foe: null, me: null, status: '', news: '', turn: null }
/** Партии ещё нет: открываем или не открылась. */
function waiting({ t }: Translator, failure: string | null, onLeave: () => void): StageGame {
  const isFailed = failure !== null
  return {
    ...{ ...EMPTY, title: 'OGS', actions: [], ask: null, chat: null },
    talk: {
      key: isFailed ? 'failed' : 'opening',
      words: (
        <StageWords
          title={isFailed ? t('Не получилось') : t('Открываем партию')}
          body={failure ?? t('Ждём ответа от OGS.')}
        />
      ),
      keys: isFailed && (
        <StageKeys>
          <Button variant="primary" data-main onClick={onLeave}>
            {t('Назад')}
          </Button>
        </StageKeys>
      ),
    },
  }
}

export function useStageGame(session: LiveSession, onLeave: () => void): StageGame {
  const i18n = useI18n()
  const { t } = i18n
  const state = useStore(session.state)
  const isLinked = useOgs(({ status }) => status === 'on')
  const now = useNow()
  const { stage, failure, shot, isSent } = state
  const board = useMemo(() => shot && boardAfter(setupOf(shot.data), shot.moves), [shot])
  const isOver = stage === 'over'
  const study = useMemo(() => shot && studiedOf(session.id, shot, isOver), [session, shot, isOver])
  if (!shot || !board || stage === 'opening' || stage === 'failed')
    return waiting(i18n, stage === 'failed' ? failure : null, onLeave)
  const { me, moves, data } = shot
  const words = isOver ? '' : statusText(shot, state, isLinked, i18n)
  const usual = isOver ? '' : usualText(shot, i18n)
  const terms = termsOf(shot, i18n)
  const side = (color: Color) => sideOf(shot, color, board.capturedBy(color), isOver ? null : now, i18n)
  return {
    title: data.ranked ? t('OGS · в рейтинг') : t('OGS · без рейтинга'),
    brief: [!isOver && t('Ход {k}', { k: moves.length + 1 }), ...terms].filter(Boolean).join(' · '),
    study,
    terms: [...terms, t('Подсказок нет ни у кого')],
    moves: moves.length,
    foe: side(otherColor(me ?? 'B')),
    me: side(me ?? 'B'),
    status: usual,
    // Ход возвращается с сервера за миг: строка от этого не мигает.
    news: words === usual || words === t('Ход отправлен…') ? '' : words,
    turn:
      me && !isOver && isMyTurn(shot) && !isSent
        ? { color: me, refuses: (point) => !!board.refusal(me, point) }
        : null,
    isBoardFree: shot.phase === 'stone removal',
    actions: actionsOf(session, shot, isSent, i18n),
    ask: me && !isOver ? askOf(session, shot, state.isResigning, i18n) : null,
    chat: me ? chatOf(session, shot, i18n) : null,
    talk: isOver
      ? {
          key: 'over',
          words: <Over id={session.id} shot={shot} />,
          keys: <OverKeys id={session.id} shot={shot} onLeave={onLeave} />,
        }
      : null,
  }
}

/** Пока партия идёт, это доска для своих веток без подсказок, даже при `disable_analysis`. */
function studiedOf(id: LiveSession['id'], { data, moves }: GameShot, isOver: boolean): Study {
  const setup = setupOf(data)
  return studyOf({
    ...{ id: `ogs/${id}`, title: 'OGS', setup, moves, komi: Number(data.komi) },
    turn: colorAt(data, 0),
    help: isOver ? 'full' : 'own',
    until: isOver ? undefined : 'game',
  })
}

function termsOf({ data }: GameShot, { t, num }: Translator): string[] {
  const { width, height, komi, handicap = 0 } = data
  return [
    `${width}×${height}`,
    t('Коми {k}', { k: num(Number(komi)) }),
    handicap > 1 ? t('Фора {n} камень|Фора {n} камня|Фора {n} камней', { n: handicap }) : '',
  ].filter(Boolean)
}

/** now: null, если часы уже ни к чему. */
function sideOf(
  shot: GameShot,
  color: Color,
  captured: number,
  now: number | null,
  { t }: Translator,
): StageSide {
  const { data, me, phase, turn, moves, clock } = shot
  const { username, rank } = color === 'B' ? data.players.black : data.players.white
  const left = now === null ? null : timeLeft(clock, color, now)
  const isActive = now !== null && phase === 'play' && turn === color
  const last = moves.at(-1)
  const isPassed = !!last && !last.point && last.color === color
  const time: StageClock | null = left && {
    time: clockText(left.seconds),
    note: left.brief ?? left.note,
    about: left.note,
    seconds: left.seconds,
    isLow: left.isRunning && left.seconds < HURRY,
  }
  return {
    color,
    name: color === me ? t('Вы') : username,
    rank: rankText(rank),
    captured,
    isActive,
    state: isActive ? (color === me ? t('ваш ход') : t('думает')) : isPassed ? t('пас') : '',
    clock: time,
  }
}

function askOf(
  session: LiveSession,
  shot: GameShot,
  isResigning: boolean,
  { t }: Translator,
): StageAsk | null {
  if (shot.phase === 'stone removal')
    return {
      ...{ yes: t('Согласиться'), no: t('Играть дальше') },
      onYes: () => session.agree(),
      onNo: () => session.resume(),
    }
  if (isAskedUndo(shot))
    return {
      ...{ yes: t('Вернуть ход'), no: t('Играем дальше') },
      onYes: () => session.giveUndo(),
      onNo: () => session.refuseUndo(),
    }
  if (!isResigning) return null
  return {
    ...{ yes: isEarly(shot) ? t('Отменить партию') : t('Сдаться'), no: t('Играть дальше') },
    onYes: () => session.resign(),
    onNo: () => session.askResign(false),
  }
}

function actionsOf(session: LiveSession, shot: GameShot, isSent: boolean, { t }: Translator): StageAction[] {
  const early = isEarly(shot)
  const mine = isMyTurn(shot)
  const site: StageAction = {
    ...{ id: 'site', icon: 'link', label: t('Открыть на OGS'), about: t('Эта же партия на их сайте') },
    place: shot.me ? 'menu' : 'row',
    href: gameAddress(session.id),
    press: () => {},
  }
  if (!shot.me) return [site]
  return [
    {
      ...{ id: 'undo', icon: 'undo', label: t('Вернуть'), about: t('Попросить вернуть ход'), place: 'row' },
      disabled: !shot.moves.length || mine,
      press: () => session.askUndo(),
    },
    {
      ...{ id: 'pass', icon: 'pass', label: t('Пас'), about: t('Пропустить ход'), place: 'row' },
      question: t('Пропустить ход?'),
      disabled: !mine || isSent,
      press: () => session.pass(),
    },
    site,
    {
      ...{ id: 'resign', icon: 'resign', place: 'menu', isGrave: true },
      label: early ? t('Отменить партию') : t('Сдаться'),
      about: early ? t('Пока сделано меньше двух ходов') : t('Партия запишется как поражение'),
      press: () => session.askResign(true),
    },
  ]
}

const TIME: Intl.DateTimeFormatOptions = { hour: '2-digit', minute: '2-digit' }
function chatOf(session: LiveSession, shot: GameShot, { t, lang }: Translator): StageChat {
  const mine = myId(shot)
  return {
    letters: session.state.getState().talk.map(({ chat_id: id, player_id: from, username, date, body }) => ({
      id,
      isMine: from === mine,
      author: from === mine ? t('Вы') : username,
      text: String(body),
      at: new Date(date * 1000).toLocaleTimeString(lang, TIME),
    })),
    send: (text) => session.talk(text),
  }
}
