// Прогресс в руках разработчика: встать на любое место тропы, вернуть прежнее, поправить запись.
import { districts, type Note, route } from '@tropa/content'
import { readJson, writeJson } from '../platform/index.ts'
import { examMark, examOf } from './exam.ts'
import { changeSaved, getSaved, replaceSaved } from './saved/store.ts'
import type { Saved } from './saved/types.ts'
import { complete } from './saved/v1.ts'

/** zero не даёт другому устройству вернуть то, что здесь убрали. */
const change = (next: Partial<Saved>): void => changeSaved(() => ({ ...next, zero: Date.now() }))

/** Сдача экзамена записана отдельно от его шага: отмечаем и снимаем обе записи вместе. */
const examMarks = new Map(districts.map((district) => [examOf(district)?.id, examMark(district)]))
const marksOf = (id: string): string[] => [id, examMarks.get(id) ?? []].flat()

export function markDone(id: string, isDone: boolean): void {
  const marks = marksOf(id)
  const others = Object.entries(getSaved().done).filter(([key]) => !marks.includes(key))
  change({ done: Object.fromEntries([...others, ...(isDone ? marks.map((key) => [key, 1] as const) : [])]) })
}
/** Всё до этого шага пройдено, он сам и дальше нет. null: пройдена вся тропа. */
export function standAt(id: string | null): void {
  const end = id === null ? route.length : route.findIndex((step) => step.id === id)
  const steps = new Set(route.flatMap((step) => marksOf(step.id)))
  const others = Object.entries(getSaved().done).filter(([key]) => !steps.has(key))
  const passed = route.slice(0, end).flatMap(({ id }) => marksOf(id).map((key): [string, 1] => [key, 1]))
  change({ done: Object.fromEntries([...others, ...passed]) })
}
/** Отдать записки или забрать обратно. */
export function holdNotes(list: readonly Note[], isHeld: boolean): void {
  const ids = list.map(({ id }) => id)
  const others = getSaved().notes.filter((known) => !ids.includes(known))
  change({ notes: isHeld ? [...others, ...ids] : others })
}
/** Отметить страницы справочника прочитанными или забыть. */
export function holdPages(pages: readonly string[], isRead: boolean): void {
  const ids = new Set(pages.map((page) => `manual/${page}`))
  const others = Object.entries(getSaved().read).filter(([id]) => !ids.has(id))
  const marks = isRead ? [...ids].map((id): [string, 1] => [id, 1]) : []
  change({ read: Object.fromEntries([...others, ...marks]) })
}
export const forgetMistakes = (): void => change({ fix: [] })

export const savedText = (): string => JSON.stringify(getSaved(), null, 2)
/** Бросает ошибку, если это не запись прогресса. */
export function loadSavedText(text: string): void {
  const state = JSON.parse(text) as Partial<Saved> | null
  if (!state || typeof state !== 'object' || Array.isArray(state)) throw new Error('Это не прогресс')
  replaceSaved({ ...complete(state), zero: Date.now() })
}

/** Прогресс, отложенный под именем. */
export interface Slot {
  title: string
  at: number
  state: Saved
}
const SLOTS = 'tropa.debug.slots'
export const readSlots = (): Slot[] => readJson<Slot[]>(SLOTS) ?? []
export const keepSlot = (title: string): void =>
  writeJson(SLOTS, [...readSlots(), { title, at: Date.now(), state: getSaved() }])
export const dropSlot = (at: number): void =>
  writeJson(
    SLOTS,
    readSlots().filter((slot) => slot.at !== at),
  )
export const loadSlot = ({ state }: Slot): void => replaceSaved({ ...complete(state), zero: Date.now() })
