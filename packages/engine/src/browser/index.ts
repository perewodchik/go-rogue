/** Поток для движка. Где потоков нет (страница открыта как файл), вернёт null. */
export function startWorker(): Worker | null {
  try {
    return new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
  } catch {
    return null
  }
}
