// Хозяин сайта: видит инструменты разработчика и пути людей. Становятся им по одноразовому ключу.
import { need } from '../fault.ts'
import type { Store } from '../store/store.ts'
import { fingerprint, looksLikeKey } from './keys.ts'

export class Admins {
  private readonly store: Store
  /** Отпечаток ключа. Сам ключ есть только у того, кому его дали. */
  private readonly lock: string | undefined

  constructor(store: Store, lock = process.env['TROPA_ADMIN']) {
    this.store = store
    this.lock = lock?.trim().toLowerCase() || undefined
  }

  has(user: number): boolean {
    return !!this.store.one('SELECT 1 FROM admins WHERE user = ?', user)
  }
  grant(user: number): void {
    this.store.run('INSERT INTO admins (user, since) VALUES (?, ?) ON CONFLICT DO NOTHING', user, Date.now())
  }
  revoke(user: number): void {
    this.store.run('DELETE FROM admins WHERE user = ?', user)
  }

  /** Ключ срабатывает один раз. */
  claim(user: number, key: unknown): void {
    const hash = typeof key === 'string' && looksLikeKey(key) ? fingerprint(key) : ''
    need(this.lock && hash === this.lock, 'admin_key', 403)
    need(!this.store.one('SELECT 1 FROM admin_keys WHERE hash = ?', hash), 'admin_key', 403)
    this.store.transaction(() => {
      this.store.run('INSERT INTO admin_keys (hash) VALUES (?)', hash)
      this.grant(user)
    })
  }
}
