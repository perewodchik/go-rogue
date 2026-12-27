// Как человек ставит камни и что ему слышно. Общее для всех партий и только для этого устройства.
import { create } from 'zustand'
import { readJson, writeJson } from '../../platform/index.ts'

export interface StageOptions {
  arrows: boolean
  /** Камень и пас ставят в два шага. */
  confirm: boolean
  /** Показывать, что пишет соперник. */
  letters: boolean
  /** Стучать последние секунды. */
  hurry: boolean
}
const KEY = 'tropa.table'
const DEFAULTS: StageOptions = { arrows: false, confirm: true, letters: true, hurry: true }

export const useStageOptions = create<StageOptions>(() => ({
  ...DEFAULTS,
  ...readJson<Partial<StageOptions>>(KEY),
}))
export function setStageOptions(change: Partial<StageOptions>): void {
  useStageOptions.setState(change)
  writeJson(KEY, useStageOptions.getState())
}
