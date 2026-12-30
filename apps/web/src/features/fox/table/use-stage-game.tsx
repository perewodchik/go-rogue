// Партия на Fox для общего стола.
import { type Color, otherColor } from '@tropa/go'
import { type Translator, useI18n } from '@tropa/i18n'
import type { FoxGame } from '@tropa/protocol'
import { Button } from '@tropa/ui'
import { useEffect, useMemo, useState } from 'react'
import { useStore } from 'zustand'
import {
  boardOf,
  clockText,
  type StageAction,
  type StageAsk,
  type StageClock,
  type StageGame,
  StageKeys,
  type StageSide,
  StageWords,
  studyOfServed,
} from '../../../table/index.ts'
import { timeLeft } from '../core/clock.ts'
import { useFox } from '../core/session.ts'
import { flawText, gradeText } from '../core/words.ts'
import type { FoxTable } from './FoxTable.ts'
import { Over, OverKeys } from './Over.tsx'
import { canAsk, isEarly, isMyTurn, statusText, usualText } from './status.ts'
import type { TableState } from './table-state.ts'
import { useFoe } from './use-foe.ts'

const HURRY = 10
const TICK = 200
/** Время по часам сервера, пока стол на экране. */
function useNow(): number {
  const drift = useFox((state) => state.drift)
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), TICK)
    return () => clearInterval(timer)
  }, [])
  return now + drift
}

const EMPTY = { brief: '', terms: [], moves: 0, foe: null, me: null, status: '', news: '', turn: null }
/** Партии на столе нет: открываем, связь закрыли или она кончилась. */
function waiting({ flaw, isLoading }: TableState, { t }: Translator, onLeave: () => void): StageGame {
  const title = isLoading ? t('Открываем партию') : flaw ? t('Связь с Fox закрыта') : t('Партии нет')
  const reason = flaw ? flawText(flaw) : t('Она уже закончилась или ещё не началась.')
  return {
    ...{ ...EMPTY, title: 'Fox', actions: [], ask: null, chat: null },
    talk: {
      key: title,
      words: <StageWords title={title} body={isLoading ? t('Ждём ответа от Fox.') : reason} />,
      keys: !isLoading && (
        <StageKeys>
          <Button variant="primary" data-main onClick={onLeave}>
            {t('Назад')}
          </Button>
        </StageKeys>
      ),
    },
  }
}

export function useStageGame(table: FoxTable, onLeave: () => void): StageGame {
  const i18n = useI18n()
  const { t } = i18n
  const state = useStore(table.state)
  const own = useFox(({ isLinked }) => isLinked)
  const fox = useFox(({ view }) => view?.status === 'on')
  const now = useNow()
  const { game, isSending } = state
  const about = useFoe(game)
  const board = useMemo(() => game && boardOf(game), [game])
  const study = useMemo(() => game && studyOfServed(game, 'Fox'), [game])
  if (!game || !board) return waiting(state, i18n, onLeave)
  const { me, moves, phase, valid } = game
  const isOver = phase === 'end'
  const isLinked = own && fox
  const words = isOver ? '' : statusText(game, state, { own, fox }, now, i18n)
  const usual = isOver ? '' : usualText(game, i18n)
  const terms = termsOf(game, i18n)
  const side = (color: Color) => sideOf(game, color, board.capturedBy(color), now, i18n)
  return {
    title: isEarly(game) ? t('Fox · в зачёт с хода {n}', { n: valid }) : t('Fox · в зачёт'),
    brief: [!isOver && t('Ход {k}', { k: moves.length + 1 }), ...terms].filter(Boolean).join(' · '),
    study,
    terms: [...terms, ...about, t('Подсказок нет ни у кого')],
    moves: moves.length,
    foe: side(otherColor(me)),
    me: side(me),
    status: usual,
    // Ход возвращается с сервера за миг: строка от этого не мигает.
    news: words === usual || words === t('Ход отправлен…') ? '' : words,
    turn: isMyTurn(game) && !isSending ? { color: me, refuses: (point) => !!board.refusal(me, point) } : null,
    actions: actionsOf(table, game, isLinked && !isSending, isLinked, i18n),
    ask: isOver ? null : askOf(table, state, isLinked, i18n),
    chat: null,
    talk: isOver
      ? { key: 'over', words: <Over game={game} />, keys: <OverKeys game={game} onLeave={onLeave} /> }
      : null,
  }
}

const termsOf = ({ n, komi, handicap }: FoxGame, { t, num }: Translator): string[] =>
  [
    `${n}×${n}`,
    t('Коми {k}', { k: num(komi) }),
    handicap > 1 ? t('Фора {n} камень|Фора {n} камня|Фора {n} камней', { n: handicap }) : '',
  ].filter(Boolean)

function sideOf(
  game: FoxGame,
  color: Color,
  captured: number,
  now: number,
  { t, num }: Translator,
): StageSide {
  const { me, players, count, turn, phase, moves } = game
  const isOver = phase === 'end'
  const isActive = !isOver && !count && turn === color
  const last = moves.at(-1)
  const isPassed = !isOver && !!last && !last.p && last.c === color
  const clockOf = (): StageClock | null => {
    if (count?.points) return { time: num(count.points[color]) }
    if (isOver) return null
    const { seconds, note, brief, isRunning } = timeLeft(game.clock, color, now)
    const isLow = isRunning && seconds < HURRY
    return { time: clockText(seconds), note: brief ?? note, about: note, seconds, isLow }
  }
  return {
    color,
    name: color === me ? t('Вы') : players[color].name,
    rank: gradeText(players[color].grade),
    captured,
    isActive,
    state: isActive ? (color === me ? t('ваш ход') : t('думает')) : isPassed ? t('пас') : '',
    clock: clockOf(),
  }
}

function askOf(table: FoxTable, state: TableState, isLinked: boolean, { t }: Translator): StageAsk | null {
  const { game, isSending, isResigning } = state
  const { count, plea, busy } = game!
  const isBusy = isSending || !!busy || !isLinked
  if (count?.stage === 'request' || count?.stage === 'offer')
    return {
      ...{ yes: count.stage === 'offer' ? t('Согласиться') : t('Посчитать'), no: t('Играть дальше'), isBusy },
      onYes: () => table.answer(true),
      onNo: () => table.answer(false),
    }
  if (isResigning)
    return {
      ...{ yes: t('Сдаться'), no: t('Играть дальше'), isAnswered: isSending || !isLinked },
      onYes: () => table.resign(),
      onNo: () => table.askResign(false),
    }
  if (!plea) return null
  return {
    ...{ yes: plea === 'undo' ? t('Вернуть ход') : t('Согласиться'), no: t('Играть дальше'), isBusy },
    onYes: () => table.reply(true),
    onNo: () => table.reply(false),
  }
}

function actionsOf(
  table: FoxTable,
  game: FoxGame,
  canSend: boolean,
  isLinked: boolean,
  { t }: Translator,
): StageAction[] {
  const isMine = canSend && isMyTurn(game)
  const isFree = canSend && canAsk(game)
  const agreed = t('Если соперник согласен')
  return [
    {
      ...{ id: 'count', icon: 'count', label: t('Посчитать'), about: agreed, place: 'row' },
      disabled: !isMine,
      press: () => table.askCount(),
    },
    {
      ...{ id: 'undo', icon: 'undo', label: t('Вернуть'), about: t('Попросить вернуть ход'), place: 'row' },
      disabled: !isFree || !game.moves.some(({ c }) => c === game.me),
      press: () => table.ask('undo'),
    },
    {
      ...{ id: 'pass', icon: 'pass', label: t('Пас'), about: t('Пропустить ход'), place: 'row' },
      question: t('Пропустить ход?'),
      disabled: !isMine,
      press: () => table.pass(),
    },
    {
      ...{ id: 'draw', icon: 'draw', label: t('Ничья'), about: agreed, place: 'menu' },
      disabled: !isFree || !game.moves.length,
      press: () => table.ask('draw'),
    },
    {
      ...{ id: 'resign', icon: 'resign', label: t('Сдаться'), place: 'menu', isGrave: true },
      about: isEarly(game) ? t('Fox её не засчитает: ходов мало') : t('Партия запишется как поражение'),
      disabled: !isLinked,
      press: () => table.askResign(true),
    },
  ]
}
