// Какой стол сейчас открыт: замечание рассказывает, что на нём стояло.
import type { Desk } from './desk.ts'

let current: Desk | null = null
export const currentDesk = (): Desk | null => current
const listeners = new Set<(desk: Desk) => void>()
/** Скажет о каждом столе, за который сели. */
export const watchDesk = (listener: (desk: Desk) => void): void => void listeners.add(listener)

/** Возвращает функцию «встали из-за стола». */
export function sitAt(desk: Desk): () => void {
  current = desk
  for (const tell of listeners) tell(desk)
  return () => {
    if (current === desk) current = null
  }
}
