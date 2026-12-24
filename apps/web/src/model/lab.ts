// Прогресс в руках разработчика: встать на любое место тропы, вернуть прежнее, поправить запись.
import { type Note, route } from '@tropa/content'
import { readJson, writeJson } from '../platform/index.ts'
import { changeSaved, getSaved, replaceSaved } from './saved/store.ts'
import type { Saved } from './saved/types.ts'
import { complete } from './saved/v1.ts'

/** zero не даёт другому устройству вернуть то, что здесь убрали. */
const change = (next: Partial<Saved>): void => changeSaved(() => ({ ...next, zero: Date.now() }))

export function markDone(id: string, isDone: boolean): void {
  const { [id]: _, ...others } = getSaved().done
  change({ done: isDone ? { ...others, [id]: 1 } : others })
}
/** Всё до этого шага пройдено, он сам и дальше нет. null: пройдена вся тропа. */
export function standAt(id: string | null): void {
  const end = id === null ? route.length : route.findIndex((step) => step.id === id)
  const steps = new Set(route.map((step) => step.id))
  const others = Object.entries(getSaved().done).filter(([key]) => !steps.has(key))
  const passed = route.slice(0, end).map((step): [string, 1] => [step.id, 1])
  change({ done: Object.fromEntries([...others, ...passed]) })
}
export function holdNote({ title }: Note, isHeld: boolean): void {
  const others = getSaved().notes.filter((known) => known !== title)
  change({ notes: isHeld ? [...others, title] : others })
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
