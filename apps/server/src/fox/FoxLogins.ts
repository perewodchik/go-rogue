// Запомненные входы в Fox. В базе они зашифрованы ключом из cookie, а у сервера этого ключа нет:
// по украденной базе или её копии пароль не узнать.
import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from 'node:crypto'
import { DAY, fingerprint } from '../accounts/keys.ts'
import type { Store } from '../store/store.ts'
import type { Login } from './enter.ts'

/** Столько помним того, кто не заходит. */
export const LOGIN_DAYS = 180
const CIPHER = 'aes-256-gcm'
const IV = 12
const TAG = 16

const lockOf = (key: string) => Buffer.from(hkdfSync('sha256', key, 'tropa_f', 'fox login', 32))
/** Закрывает ключом из cookie. Так же закрыто всё, что копии сервера говорят друг другу о Fox. */
export function close(key: string, content: object): Buffer {
  const iv = randomBytes(IV)
  const cipher = createCipheriv(CIPHER, lockOf(key), iv)
  const text = Buffer.concat([cipher.update(JSON.stringify(content), 'utf8'), cipher.final()])
  return Buffer.concat([iv, cipher.getAuthTag(), text])
}
export function open<T>(key: string, box: Uint8Array): T {
  const decipher = createDecipheriv(CIPHER, lockOf(key), box.subarray(0, IV))
  decipher.setAuthTag(box.subarray(IV, IV + TAG))
  const text = Buffer.concat([decipher.update(box.subarray(IV + TAG)), decipher.final()])
  return JSON.parse(text.toString('utf8')) as T
}

export class FoxLogins {
  private readonly store: Store

  constructor(store: Store) {
    this.store = store
  }

  /** key: метка браузера из cookie. */
  read(key: string): Login | null {
    const sql = 'SELECT box, seen FROM fox_logins WHERE hash = ?'
    const row = this.store.one<{ box: Uint8Array; seen: number }>(sql, fingerprint(key))
    if (!row) return null
    const now = Date.now()
    if (now - row.seen > DAY)
      this.store.run('UPDATE fox_logins SET seen = ? WHERE hash = ?', now, fingerprint(key))
    try {
      return open<Login>(key, row.box)
    } catch {
      // Запись испорчена, толку от неё нет.
      this.forget(key)
      return null
    }
  }
  keep(key: string, login: Login): void {
    const sql = 'INSERT OR REPLACE INTO fox_logins (hash, box, seen) VALUES (?, ?, ?)'
    this.store.run(sql, fingerprint(key), close(key, login), Date.now())
  }
  forget(key: string): void {
    this.store.run('DELETE FROM fox_logins WHERE hash = ?', fingerprint(key))
  }
  sweep(): void {
    this.store.run('DELETE FROM fox_logins WHERE seen < ?', Date.now() - LOGIN_DAYS * DAY)
  }
}
