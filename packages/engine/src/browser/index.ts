import { createInlineEngine } from '../inline.ts'
import type { Engine } from '../types.ts'
import { engineOver } from './worker-engine.ts'

export { engineOver }

/** Движок для страницы: в отдельном потоке, а где потоков нет, на месте. */
export function createWorkerEngine(): Engine {
  try {
    return engineOver(new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }))
  } catch {
    return createInlineEngine()
  }
}
