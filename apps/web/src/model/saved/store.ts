// Один общий прогресс: пишется в браузер сразу, а на сервер его отправляет sync.
// Меняют его только соседние файлы model, каждый свои поля. Экраны зовут их функции.
import { create } from 'zustand'
import { withEvidence } from '../skills/evidence.ts'
import type { Saved } from './types.ts'
import { readSaved, writeSaved } from './v1.ts'

/** Подписка на часть прогресса. */
export const useSaved = create<Saved>()(() => withEvidence(readSaved(), Date.now()))

export const getSaved = (): Saved => useSaved.getState()

type LocalListener = () => void
const localListeners = new Set<LocalListener>()
/** Прогресс изменил человек на этом устройстве, а не ответ сервера. */
export function onLocalChange(listener: LocalListener): () => void {
  localListeners.add(listener)
  return () => localListeners.delete(listener)
}

/** Заменяет прогресс целиком. fromServer: отправлять обратно не нужно. */
export function replaceSaved(next: Saved, { fromServer = false } = {}): void {
  const { demo: _, ...state } = withEvidence(next, Date.now())
  writeSaved(state as Saved)
  useSaved.setState(state as Saved, true)
  if (!fromServer) for (const listener of localListeners) listener()
}

export function changeSaved(change: (state: Saved) => Partial<Saved>): void {
  const state = getSaved()
  replaceSaved({ ...state, ...change(state) })
}
