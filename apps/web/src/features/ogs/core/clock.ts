// Часы OGS: сколько осталось и что написать под цифрами.
import type { Color } from '@tropa/go'
import { i18n } from '@tropa/i18n'
import type { OgsClock, PlayerTime } from './types.ts'

export interface TimeLeft {
  seconds: number
  /** «и 5 × 30 с», «последний период». */
  note: string
  isRunning: boolean
}
type Reserve = Exclude<PlayerTime, number>

/** now: время по часам OGS. */
export function timeLeft(clock: OgsClock | null, color: Color, now: number): TimeLeft | null {
  if (!clock) return null
  const side = color === 'B' ? 'black' : 'white'
  const isTurn = clock.current_player === clock[`${side}_player_id`]
  const time = clock[`${side}_time`]
  const isPaused = clock.pause?.paused ?? !!clock.paused_since
  const isRunning = isTurn && !isPaused && !clock.stone_removal_mode
  const untilEnd = Math.max(0, (clock.expiration - now) / 1000)
  if (clock.start_mode && isTurn)
    return { seconds: untilEnd, note: i18n.now.t('на первый ход'), isRunning: true }
  if (typeof time === 'number')
    return { seconds: isRunning ? untilEnd : resting(time, clock), note: '', isRunning }
  if (!time) return null
  const spent = isRunning && !clock.start_mode ? Math.max(0, (now - clock.last_move) / 1000) : 0
  return { ...reserveLeft(time, spent), isRunning }
}
/** Число бывает и остатком, и моментом, когда время выйдет. */
const MOMENT = 1e11
const resting = (time: number, { last_move }: OgsClock) =>
  Math.max(0, (time > MOMENT ? time - last_move : time) / 1000)

function reserveLeft(time: Reserve, spent: number): Pick<TimeLeft, 'seconds' | 'note'> {
  const { t } = i18n.now
  const main = time.thinking_time - spent
  if (time.periods !== undefined) return periodsLeft(time, main, spent)
  if (time.block_time !== undefined && main <= 0)
    return {
      seconds: Math.max(0, time.block_time - Math.max(0, spent - time.thinking_time)),
      note: t('на {n} ход|на {n} хода|на {n} ходов', { n: time.moves_left ?? 0 }),
    }
  return { seconds: Math.max(0, main), note: '' }
}
function periodsLeft(time: Reserve, main: number, spent: number): Pick<TimeLeft, 'seconds' | 'note'> {
  const { t } = i18n.now
  const { periods = 0, period_time: period = 1 } = time
  if (main > 0) return { seconds: main, note: t('и {p} × {s} с', { p: periods, s: Math.round(period) }) }
  const over = time.thinking_time > 0 ? -main : spent
  const n = Math.max(0, periods - Math.floor(over / period))
  return {
    seconds: n ? period - (over % period) : 0,
    note: n > 1 ? t('ещё {n} период|ещё {n} периода|ещё {n} периодов', { n }) : t('последний период'),
  }
}

const DAY = 86_400
export function clockText(seconds: number): string {
  if (seconds >= 2 * DAY) return i18n.now.t('{n} день|{n} дня|{n} дней', { n: Math.floor(seconds / DAY) })
  const all = Math.ceil(seconds)
  const hours = Math.floor(all / 3600)
  const minutes = Math.floor(all / 60) % 60
  const two = (value: number) => String(value).padStart(2, '0')
  return hours ? `${hours}:${two(minutes)}:${two(all % 60)}` : `${minutes}:${two(all % 60)}`
}
