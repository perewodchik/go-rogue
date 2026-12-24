import { type Color, type Score } from '@tropa/go'
import { type Translator, useI18n } from '@tropa/i18n'
import type { GameView } from '@tropa/protocol'
import { StoneDot } from '@tropa/ui'
import { type ReactNode, useEffect, useState } from 'react'
import { seatName } from '../../../model/index.ts'
import { type PlayerPlate, Players } from '../../../table/index.ts'
import { Face } from '../Face.tsx'
import { boardOf, isCounted, scoreOf } from './BoardFollower.ts'
import styles from './Plates.module.css'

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
const two = (value: number) => String(value).padStart(2, '0')
function clockText(seconds: number): string {
  const all = Math.ceil(seconds)
  const minutes = Math.floor(all / 60)
  const hours = Math.floor(minutes / 60)
  return hours ? `${hours}:${two(minutes % 60)}:${two(all % 60)}` : `${minutes}:${two(all % 60)}`
}

const isAway = ({ players, you, phase }: GameView, color: Color): boolean =>
  !!players[color] && !players[color].on && color !== you && phase !== 'end'
const hasAgreed = ({ phase, agreed }: GameView, color: Color) => phase === 'score' && agreed[color]

function noteOf(game: GameView, color: Color, captured: number, { t }: Translator): string {
  const seat = game.players[color]
  if (!seat) return t('Место свободно')
  if (hasAgreed(game, color)) return t('Согласие есть')
  if (isAway(game, color)) return t('Не за доской')
  if (captured) return t('Взято камней: {n}', { n: captured })
  if (color === game.you) return t('Это вы')
  return seat.kind === 'user' ? t('С аккаунтом') : seat.kind === 'guest' ? t('Гость') : ''
}

interface PlatesProps {
  game: GameView
  drift: number
  className?: string
  children?: ReactNode
}
/** Оба игрока: портреты, камни, часы, а при подсчёте очки. */
export function Plates({ game, drift, className = '', children }: PlatesProps) {
  const i18n = useI18n()
  const left = useClock(game, drift)
  const board = boardOf(game)
  const score: Score | null = isCounted(game) ? scoreOf(game) : null
  const plate = (color: Color): PlayerPlate => {
    const seat = game.players[color]
    const look = [isAway(game, color) && styles['away'], hasAgreed(game, color) && styles['agreed']]
    return {
      name: seat ? seatName(seat) : i18n.t('Соперник'),
      note: noteOf(game, color, board.capturedBy(color), i18n),
      time: score ? i18n.num(score[color].all) : left ? clockText(left[color]) : '',
      low: !!left && game.clock!.run === color && left[color] < HURRY,
      className: look.filter(Boolean).join(' '),
      mark: (
        <span className={styles['mark']}>
          <Face face={seat?.face} className={styles['face']} />
          <StoneDot color={color} className={color === 'W' ? styles['white'] : ''} />
        </span>
      ),
    }
  }
  return (
    <Players
      className={`${styles['plates']} ${className}`}
      plates={{ B: plate('B'), W: plate('W') }}
      bottom={game.you || 'B'}
      active={game.turn}
    >
      {children}
    </Players>
  )
}
