import { note, playChime, playKnock } from '../platform/index.ts'
import { changeSaved, getSaved, useSaved } from './saved/store.ts'
import type { Settings } from './saved/types.ts'

export const useSettings = (): Settings => useSaved((state) => state.set)
export const getSettings = (): Settings => getSaved().set

export function setSetting<K extends keyof Settings>(key: K, value: Settings[K]): void {
  note('set', { key, value, was: getSettings()[key] })
  changeSaved((state) => ({ set: { ...state.set, [key]: value } }))
}

/** Чьими цветами красить приложение за этим столом. У пруда и чистого цвета своего района нет. */
const PAINTS: Record<string, string> = { pond: 'temple', plain: 'neutral', navy: 'navy' }
/** Стол и цвета выбирают вместе: это одно место. */
export function setPlace(scene: string): void {
  setSetting('scene', scene)
  setSetting('theme', PAINTS[scene] ?? scene)
}

/** Стук камня и мелодия, если звук включён. */
export const knock = (force?: number): void => {
  if (getSettings().sound) playKnock(force)
}
export const chime = (): void => {
  if (getSettings().sound) playChime()
}
