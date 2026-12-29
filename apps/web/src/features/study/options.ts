// Как человек пользуется окном разбора и где он его оставил. Только для этого устройства.
import { create } from 'zustand'
import { readJson, writeJson } from '../../platform/index.ts'
import type { Box } from './place.ts'

export interface StudyOptions {
  land: boolean
  best: boolean
  /** Номера на камнях, которые поставил человек. */
  numbers: boolean
  /** Где стоит окно на компьютере. null: ещё не двигали. */
  box: Box | null
  /** Высота шторки в долях окна. null: какая нужна доске. */
  sheet: number | null
}
const KEY = 'tropa.study'
const DEFAULTS: StudyOptions = { land: false, best: false, numbers: true, box: null, sheet: null }

export const useStudyOptions = create<StudyOptions>(() => ({
  ...DEFAULTS,
  ...readJson<Partial<StudyOptions>>(KEY),
}))
export function setStudyOptions(change: Partial<StudyOptions>): void {
  useStudyOptions.setState(change)
  writeJson(KEY, useStudyOptions.getState())
}
