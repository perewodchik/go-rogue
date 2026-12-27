// Часы Fox: основное время, потом периоды. Период сгорает, если за него не сходить.
import type { Color } from '@tropa/go'
import { i18n } from '@tropa/i18n'
import type { FoxClock } from '@tropa/protocol'

export interface TimeLeft {
  seconds: number
  /** «и 3 × 30 с», «последний период». */
  note: string
  /** «3×30»: столько периодов в запасе. */
  brief?: string
  isRunning: boolean
}

/** now: время по часам сервера. */
export function timeLeft(clock: FoxClock, color: Color, now: number): TimeLeft {
  const { t } = i18n.now
  const { main, periods, byo } = clock[color]
  const isRunning = clock.run === color && clock.stop === null
  const spent = clock.run === color ? Math.max(0, (clock.stop ?? now) - clock.since) / 1000 : 0
  if (!periods) return { seconds: Math.max(0, main - spent), note: '', isRunning }
  if (main > spent)
    return {
      seconds: main - spent,
      note: t('и {p} × {s} с', { p: periods, s: clock.per }),
      brief: `${periods}×${clock.per}`,
      isRunning,
    }
  // Первый период мог начаться раньше: от него осталось byo, следующие целые.
  let seconds = byo - (spent - main)
  let n = periods
  while (seconds <= 0 && n > 1 && clock.per > 0) {
    seconds += clock.per
    n--
  }
  return {
    seconds: Math.max(0, seconds),
    note: n > 1 ? t('ещё {n} период|ещё {n} периода|ещё {n} периодов', { n }) : t('последний период'),
    brief: `${n}×${clock.per}`,
    isRunning,
  }
}
