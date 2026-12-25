// Кто пришёл с запросом: человек с аккаунтом, гость или никто.
import type { ServerResponse } from 'node:http'
import { cleanLine } from '../clean.ts'
import { Fault } from '../fault.ts'
import type { Limit } from '../http/limiter.ts'
import { readCookies, setCookie, type Untrusted } from '../http/messages.ts'
import type { Request } from '../http/request.ts'
import type { Accounts, Session, UserRow } from './accounts.ts'
import type { GuestRow, Guests } from './guests.ts'
import { GUEST_DAYS, SESSION_DAYS } from './keys.ts'
import { goodFace } from './names.ts'
import { guestKey, type Player, type PlayerKey, userKey } from './player.ts'

const SESSION = 'tropa_s'
const GUEST = 'tropa_g'

export class Visitor {
  readonly session: Session | null
  private readonly sessionKey: string | undefined
  private guestRow: GuestRow | null
  private readonly request: Request
  private readonly guests: Guests

  constructor(request: Request, accounts: Accounts, guests: Guests) {
    const cookies = readCookies(request.req)
    this.request = request
    this.guests = guests
    this.sessionKey = cookies[SESSION]
    this.session = accounts.findSession(this.sessionKey)
    this.guestRow = guests.find(cookies[GUEST])
  }

  get user(): UserRow | null {
    return this.session?.user ?? null
  }
  get guest(): GuestRow | null {
    return this.guestRow
  }
  /** Все ключи этого браузера: в аккаунт могли войти, не забрав гостевые партии. */
  get keys(): PlayerKey[] {
    const { user, guest } = this
    return [...(user ? [userKey(user.id)] : []), ...(guest ? [guestKey(guest.id)] : [])]
  }
  /** Чья история показывается. */
  get owner(): PlayerKey | null {
    return this.keys[0] ?? null
  }

  /** Дальше можно только с аккаунтом. */
  member(): UserRow {
    if (!this.user) throw new Fault('auth', 401)
    return this.user
  }

  /** Дальше только хозяину сайта. Остальным этого адреса будто нет. */
  admin(): UserRow {
    if (!this.user?.admin) throw new Fault('none', 404)
    return this.user
  }

  /** Место за доской. Аккаунт садится под своим именем, гость называется сам. */
  asPlayer(introduction: Untrusted<{ name: string; face: string }>, limit: Limit): Player {
    if (this.user) return { who: userKey(this.user.id), name: this.user.name, face: this.user.face }
    const name = cleanLine(introduction.name, 24)
    const face = goodFace(introduction.face)
    if (!this.guestRow) {
      limit(`guest:${this.request.ip}`, 60, 3600)
      const { guest, key } = this.guests.create(name, face)
      this.guestRow = guest
      this.keepCookie(GUEST, key, GUEST_DAYS)
    } else if (name && (name !== this.guestRow.name || face !== this.guestRow.face)) {
      this.guests.rename(this.guestRow.id, name, face)
      this.guestRow = { ...this.guestRow, name, face }
    }
    return { who: guestKey(this.guestRow.id), name: this.guestRow.name, face: this.guestRow.face }
  }

  enter = (key: string): void => this.keepCookie(SESSION, key, SESSION_DAYS)
  /** Продлевает вход, если человек приходит. */
  stayLogged(): void {
    if (this.session?.fresh && this.sessionKey) this.enter(this.sessionKey)
  }
  leave = (): void => this.keepCookie(SESSION, '', 0)
  forgetGuest = (): void => this.keepCookie(GUEST, '', 0)

  private keepCookie(name: string, value: string, days: number): void {
    const res: ServerResponse = this.request.res
    setCookie(res, name, value, { secure: this.request.secure, days })
  }
}
