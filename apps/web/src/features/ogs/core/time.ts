// Часы, которые предлагаем на OGS.
import type { OgsTime, Pace } from './types.ts'

/** Запас, добавка за ход и предел, в секундах. */
const FISCHER = {
  blitz: [30, 5, 60],
  rapid: [180, 10, 600],
  live: [600, 20, 1800],
} as const
const DAY = 86_400

export function clockFor(speed: Pace): OgsTime {
  if (speed === 'correspondence')
    return { system: 'simple', time_control: 'simple', speed, per_move: DAY, pause_on_weekends: false }
  const [initial_time, time_increment, max_time] = FISCHER[speed]
  const clock = { system: 'fischer', time_control: 'fischer', speed, pause_on_weekends: false }
  return { ...clock, initial_time, time_increment, max_time }
}
