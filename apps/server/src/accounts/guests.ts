// Гость садится за доску без аккаунта. Заводим его, только когда он что-то делает.
import type { Store } from '../store/store.ts'
import { DAY, fingerprint, GUEST_DAYS, looksLikeKey, newKey } from './keys.ts'

export interface GuestRow {
  id: number
  name: string
  face: string
  seen: number
}

export class Guests {
  private readonly store: Store

  constructor(store: Store) {
    this.store = store
  }

  find(key: string | undefined): GuestRow | null {
    if (!looksLikeKey(key)) return null
    const guest = this.store.one<GuestRow>('SELECT * FROM guests WHERE hash = ?', fingerprint(key))
    const now = Date.now()
    if (guest && now - guest.seen > DAY)
      this.store.run('UPDATE guests SET seen = ? WHERE id = ?', now, guest.id)
    return guest ?? null
  }

  create(name: string, face: string): { guest: GuestRow; key: string } {
    const key = newKey()
    const now = Date.now()
    const sql = 'INSERT INTO guests (hash, name, face, created, seen) VALUES (?, ?, ?, ?, ?)'
    const { lastId } = this.store.run(sql, fingerprint(key), name, face, now, now)
    return { guest: { id: lastId, name, face, seen: now }, key }
  }

  rename(id: number, name: string, face: string): void {
    this.store.run('UPDATE guests SET name = ?, face = ? WHERE id = ?', name, face, id)
  }

  /** Убирает тех, кто давно не приходил и ничего не оставил. */
  sweep(): void {
    this.store.run(
      `DELETE FROM guests WHERE seen < ?
        AND NOT EXISTS (SELECT 1 FROM history WHERE owner = 'g' || guests.id)
        AND NOT EXISTS (SELECT 1 FROM games WHERE 'g' || guests.id IN (b, w, host))`,
      Date.now() - GUEST_DAYS * DAY,
    )
  }
}
