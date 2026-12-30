// Повторение выученных линий: через 1, 3 и 7 дней. Ошибка возвращает линию на завтра.
// Каждое повторение это отдельная запись среди прочитанного: так их сливает общий прогресс.
import { markRead, type Saved } from '../../../model/index.ts'

const GAPS = [1, 3, 7]
const DAY = 86_400_000
/** Номер дня по часам человека: ночью новый день начинается у него, а не в Лондоне. */
export function dayOf(time: number | Date): number {
  const date = new Date(time)
  return Math.floor((date.getTime() - date.getTimezoneOffset() * 60_000) / DAY)
}
/** Полдень этого дня: чтобы показать дату. */
export const dateOf = (day: number): Date => {
  const date = new Date(day * DAY)
  return new Date(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), 12)
}

const PREFIX = 'recall/'
export const noteRecall = (lesson: string, isClean: boolean, day = dayOf(Date.now())): void =>
  markRead(`${PREFIX}${lesson}/${day}/${isClean ? 'ok' : 'miss'}`)

/** Дни, когда линии пора вспомнить. Выученных до конца здесь нет. */
export function duesOf({ read }: Pick<Saved, 'read'>): Map<string, number> {
  const events = Object.keys(read)
    .filter((key) => key.startsWith(PREFIX))
    .map((key) => {
      const [, lesson, day, end] = key.split('/')
      return { lesson: lesson!, day: Number(day), isClean: end === 'ok' }
    })
    // В один день бывают и ошибка, и чистый проход: ошибка важнее.
    .sort((a, b) => a.day - b.day || Number(a.isClean) - Number(b.isClean))
  const states = new Map<string, { step: number; due: number }>()
  for (const { lesson, day, isClean } of events) {
    const { step, due } = states.get(lesson) ?? { step: -1, due: day }
    if (!isClean) states.set(lesson, { step: Math.max(step, 0), due: day + 1 })
    // Раньше срока повторять можно, но срок это не двигает.
    else if (day >= due) states.set(lesson, { step: step + 1, due: day + (GAPS[step + 1] ?? Infinity) })
  }
  return new Map([...states].map(([lesson, { due }]) => [lesson, due]))
}

/** Что вспомнить сегодня. */
export const dueToday = (state: Pick<Saved, 'read'>, today = dayOf(Date.now())): string[] =>
  [...duesOf(state)].filter(([, due]) => due <= today).map(([lesson]) => lesson)

/** День ближайшего повторения. Нет: повторять больше нечего. */
export function nextDue(state: Pick<Saved, 'read'>): number | null {
  const next = Math.min(...duesOf(state).values())
  return Number.isFinite(next) ? next : null
}
