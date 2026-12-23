// Защита от подбора пароля. Пять ошибок подряд дают паузу 30 секунд, дальше вдвое длиннее, до часа.
import { Fault } from '../fault.ts'
import { loginKey } from './names.ts'

interface Tries {
  count: number
  at: number
  till: number
}
interface Door {
  key: string
  max: number
  /** Счёт по адресу не обнуляем: иначе его сбрасывали бы входом в свой аккаунт. */
  keeps?: true
}
const HOUR = 3600e3

const doorsOf = (login: string, ip: string): Door[] => [
  { key: `l:${loginKey(login)}|${ip}`, max: 5 },
  { key: `i:${ip}`, max: 25, keeps: true },
  { key: `a:${loginKey(login)}`, max: 60 },
]

export class Doors {
  private readonly tries = new Map<string, Tries>()

  constructor() {
    setInterval(() => this.forgetOld(), 60e3).unref()
  }

  /** Попытку считаем до проверки, чтобы пачка запросов сразу не прошла. */
  knock(login: string, ip: string): void {
    const now = Date.now()
    const doors = doorsOf(login, ip)
    const left = Math.max(...doors.map(({ key }) => (this.tries.get(key)?.till ?? 0) - now))
    if (left > 0) throw new Fault('slow', 429, { wait: Math.ceil(left / 1e3) })
    for (const { key, max } of doors) {
      const count = (this.tries.get(key)?.count ?? 0) + 1
      const till =
        count >= max ? now + Math.min(HOUR, 30e3 * 2 ** (count - max)) : (this.tries.get(key)?.till ?? 0)
      this.tries.set(key, { count, at: now, till })
    }
  }

  /** Пароль подошёл. */
  forgive(login: string, ip: string): void {
    for (const { key, keeps } of doorsOf(login, ip)) {
      const tries = this.tries.get(key)
      if (!keeps) this.tries.delete(key)
      else if (tries) this.tries.set(key, { ...tries, count: tries.count - 1, till: 0 })
    }
  }

  private forgetOld(): void {
    const now = Date.now()
    for (const [key, { till, at }] of this.tries) if (till < now && at < now - HOUR) this.tries.delete(key)
  }
}
