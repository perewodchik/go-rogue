// Как человек пользуется окном анализа и где он его оставил. Только для этого устройства.
import { create } from 'zustand'
import { readJson, writeJson } from '../../platform/index.ts'
import type { Place } from './place.ts'

/** Разделы под ходами. */
export type Part = 'score' | 'branches' | 'board'

export interface StudyOptions {
  land: boolean
  best: boolean
  /** Номера на камнях, которые поставил человек. */
  numbers: boolean
  part: Part
  /** Где стоит окно на компьютере и какая в нём доска. null: ещё не двигали. */
  place: Place | null
}
const KEY = 'tropa.study'
const DEFAULTS: StudyOptions = { land: false, best: false, numbers: true, part: 'score', place: null }

export const useStudyOptions = create<StudyOptions>(() => ({
  ...DEFAULTS,
  ...readJson<Partial<StudyOptions>>(KEY),
}))
export function setStudyOptions(change: Partial<StudyOptions>): void {
  useStudyOptions.setState(change)
  writeJson(KEY, useStudyOptions.getState())
}
