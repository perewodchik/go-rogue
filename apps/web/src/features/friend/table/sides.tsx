// Дощечки игроков: лицо, имя, часы, а при подсчёте очки.
import type { Color, Score } from '@tropa/go'
import { type Translator, useI18n } from '@tropa/i18n'
import type { GameView } from '@tropa/protocol'
import { useEffect, useMemo, useState } from 'react'
import { seatName } from '../../../model/index.ts'
import { boardOf, clockText, type StageClock, type StageSide } from '../../../table/index.ts'
import { Face } from '../Face.tsx'
import { isCounted, scoreOf } from './BoardFollower.ts'

const HURRY = 20
const TICK = 200
/** Сколько секунд осталось. Пересчитывается само, пока часы идут. */
function useClock({ clock, phase }: GameView, drift: number): Record<Color, number> | null {
  const [now, setNow] = useState(Date.now)
  const isRunning = !!clock && phase === 'play'
  useEffect(() => {
    if (!isRunning) return
    setNow(Date.now())
    const timer = setInterval(() => setNow(Date.now()), TICK)
    return () => clearInterval(timer)
  }, [isRunning, clock])
  if (!isRunning) return null
  const left = (color: Color) =>
    Math.max(0, clock[color] - (clock.run === color ? now + drift - clock.since : 0)) / 1000
  return { B: left('B'), W: left('W') }
}

/** Что под именем: где человек и кто он. Про себя это и так известно. */
function noteOf(game: GameView, color: Color, { t }: Translator): string {
  const { players, phase, agreed, you } = game
  const seat = players[color]
  if (!seat) return t('Место свободно')
  if (phase === 'score' && agreed[color]) return t('Согласие есть')
  if (!seat.on && color !== you && phase !== 'end') return t('Не за доской')
  if (color === you) return ''
  return seat.kind === 'user' ? t('С аккаунтом') : seat.kind === 'guest' ? t('Гость') : ''
}

/** Сколько добавляют за ход. */
const ADDED: Partial<Record<NonNullable<GameView['clock']>['kind'], number>> = { '10+5': 5, '20+10': 10 }

export function useSides(game: GameView, drift: number): (color: Color) => StageSide {
  const i18n = useI18n()
  const { t, num } = i18n
  const left = useClock(game, drift)
  const board = useMemo(() => boardOf(game), [game])
  const score: Score | null = useMemo(() => (isCounted(game) ? scoreOf(game) : null), [game])
  const { you, players, clock, turn, phase, moves } = game
  const clockOf = (color: Color): StageClock | null => {
    if (score) return { time: num(score[color].all) }
    if (!left) return null
    const n = ADDED[clock!.kind]
    return {
      time: clockText(left[color]),
      note: n ? t('+{n} с', { n }) : undefined,
      about: n ? t('За каждый ход добавляется {n} с', { n }) : undefined,
      seconds: left[color],
      isLow: clock!.run === color && left[color] < HURRY,
    }
  }
  const last = moves.at(-1)
  return (color) => {
    const isActive = phase === 'play' && turn === color
    const isPassed = phase === 'play' && !!last && !last.p && last.c === color
    const seat = players[color]
    return {
      color,
      name: color === you ? t('Вы') : seat ? seatName(seat) : t('Соперник'),
      rank: noteOf(game, color, i18n),
      captured: board.capturedBy(color),
      isActive,
      state: isActive ? (color === you ? t('ваш ход') : t('думает')) : isPassed ? t('пас') : '',
      clock: clockOf(color),
      face: <Face face={seat?.face} />,
    }
  }
}
