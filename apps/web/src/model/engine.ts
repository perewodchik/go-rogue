import type { Engine } from '@tropa/engine'

let engine: Promise<Engine> | undefined

/** Один движок на приложение: в отдельном потоке, а на странице, открытой как файл, на месте. */
export const getEngine = (): Promise<Engine> => (engine ??= newEngine())

/** Отдельный движок: его работа не отнимает времени у соперника. */
export async function newEngine(): Promise<Engine> {
  if (__AS_FILE__) return (await import('@tropa/engine')).createInlineEngine()
  return (await import('@tropa/engine/browser')).createWorkerEngine()
}
