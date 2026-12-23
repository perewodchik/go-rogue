import { Fault } from '../fault.ts'

export type Limit = (key: string, max: number, seconds: number) => void

/** Частота: не больше max раз за окно в seconds секунд. */
export function createLimiter(): Limit {
  const windows = new Map<string, { count: number; till: number }>()
  setInterval(() => {
    const now = Date.now()
    for (const [key, window] of windows) if (window.till < now) windows.delete(key)
  }, 60e3).unref()

  return (key, max, seconds) => {
    const now = Date.now()
    let window = windows.get(key)
    if (!window || window.till < now) windows.set(key, (window = { count: 0, till: now + seconds * 1e3 }))
    if (++window.count > max) throw new Fault('slow', 429, { wait: Math.ceil((window.till - now) / 1e3) })
  }
}
