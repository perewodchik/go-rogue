// Закреплённые ники: чьи партии человек смотрит чаще всего. Живут в этом браузере.
import { create } from 'zustand'
import { readJson, writeJson } from '../../../platform/index.ts'
import type { PastServer } from './past-game.ts'

const KEY = 'tropa.pins'
/** Больше в строку не помещается, самый старый уступает место. */
const MOST = 8
type Pins = Partial<Record<PastServer, string[]>>

const usePinned = create<Pins>()(() => readJson<Pins>(KEY) ?? {})
const NONE: string[] = []
export const usePins = (from: PastServer): string[] => usePinned((pins) => pins[from] ?? NONE)

export function togglePin(from: PastServer, name: string): void {
  const now = usePinned.getState()[from] ?? NONE
  const next = now.includes(name) ? now.filter((one) => one !== name) : [name, ...now].slice(0, MOST)
  usePinned.setState({ [from]: next })
  writeJson(KEY, { ...usePinned.getState(), [from]: next })
}
