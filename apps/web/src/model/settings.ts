import { note, playChime, playKnock } from '../platform/index.ts'
import { changeSaved, getSaved, useSaved } from './saved/store.ts'
import type { Settings } from './saved/types.ts'

export const useSettings = (): Settings => useSaved((state) => state.set)
export const getSettings = (): Settings => getSaved().set

export function setSetting<K extends keyof Settings>(key: K, value: Settings[K]): void {
  note('set', { key, value, was: getSettings()[key] })
  changeSaved((state) => ({ set: { ...state.set, [key]: value } }))
}

/** Стук камня и мелодия, если звук включён. */
export const knock = (force?: number): void => {
  if (getSettings().sound) playKnock(force)
}
export const chime = (): void => {
  if (getSettings().sound) playChime()
}
