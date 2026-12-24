// Какой стол сейчас открыт: замечание рассказывает, что на нём стояло.
import type { Desk } from './desk.ts'

let current: Desk | null = null
export const currentDesk = (): Desk | null => current
/** Возвращает функцию «встали из-за стола». */
export function sitAt(desk: Desk): () => void {
  current = desk
  return () => {
    if (current === desk) current = null
  }
}
