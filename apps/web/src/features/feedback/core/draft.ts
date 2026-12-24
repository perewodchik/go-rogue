// Черновик: переживает закрытую форму, другой раздел и перезагрузку.
import { create } from 'zustand'
import { readDraft, writeDraft } from './box.ts'
import type { Draft, DraftShot } from './types.ts'

const blank = (): Draft => ({ text: '', shot: null, marks: [] })
export const useDraft = create<Draft>()(blank)

const PAUSE = 250
let later: ReturnType<typeof setTimeout> | undefined

export function changeDraft(part: Partial<Draft>): void {
  useDraft.setState(part)
  clearTimeout(later)
  later = setTimeout(() => {
    const { text, shot, marks } = useDraft.getState()
    const { find: _, ...kept } = shot ?? {}
    void writeDraft({ text, shot: shot && (kept as DraftShot), marks })
  }, PAUSE)
}
/** Забирает черновик и начинает новый. */
export function takeDraft(): Draft {
  const taken = useDraft.getState()
  clearTimeout(later)
  useDraft.setState(blank())
  void writeDraft(blank())
  return taken
}
/** Вспоминает черновик, если ничего ещё не написали. */
export async function restoreDraft(): Promise<void> {
  const kept = await readDraft()
  const { text, shot } = useDraft.getState()
  if (kept && !text && !shot) useDraft.setState({ ...blank(), ...kept })
}
