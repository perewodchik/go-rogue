// Часы партии на Fox. Время считает Fox, мы помним, что он сказал в последний раз и когда.
import type { Color } from '@tropa/go'
import type { FoxClock, FoxTime } from '@tropa/protocol'
import type { Message } from './wire.ts'

/** Сколько осталось игроку. Чего Fox не прислал, то не изменилось. */
export function readTime(message: Message, first: number, old: FoxTime): FoxTime {
  const part = (field: number, known: number) =>
    message.has(field) ? Math.max(0, message.signed(field)) : known
  return { main: part(first, old.main), periods: part(first + 1, old.periods), byo: part(first + 2, old.byo) }
}

/** Fox назвал остаток. Если это время идёт, дальше считаем от этого мига. */
export function setTime(clock: FoxClock, color: Color, countdown: Message, now: number): void {
  clock[color] = readTime(countdown, 2, clock[color])
  if (clock.run === color) restart(clock, color, now)
}
export function restart(clock: FoxClock, run: Color | null, now: number): void {
  clock.run = run
  clock.since = now
  if (clock.stop !== null) clock.stop = now
}
/** Часы замирают и потом идут с того же места. */
export function holdClock(clock: FoxClock, isStill: boolean, now: number): void {
  if (isStill) clock.stop ??= now
  else if (clock.stop !== null) {
    clock.since += now - clock.stop
    clock.stop = null
  }
}
