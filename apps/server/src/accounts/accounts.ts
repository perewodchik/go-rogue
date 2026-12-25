import type { SavedState, StoredState, User } from '@tropa/protocol'
import { cleanLine } from '../clean.ts'
import { Fault, need } from '../fault.ts'
import type { Untrusted } from '../http/messages.ts'
import type { Store } from '../store/store.ts'
import { Doors } from './doors.ts'
import { DAY, fingerprint, looksLikeKey, newKey, SESSION_DAYS } from './keys.ts'
import { goodFace, goodLang, goodLogin, loginKey } from './names.ts'
import { checkPassword, hashPassword, requireGoodPassword } from './passwords.ts'

export interface UserRow {
  id: number
  login: string
  name: string
  face: string
  lang: User['lang']
  pass: string
  created: number
  state: string | null
  rev: number
  state_at: number
  /** Хозяин сайта: 1 или 0. */
  admin: number
}
export interface Session {
  user: UserRow
  hash: string
  /** Пора продлить cookie. */
  fresh: boolean
}
export interface Entry {
  user: UserRow
  /** Ключ сессии для cookie. */
  key: string
}
type Credentials = Untrusted<{ login: string; password: string }>
type Profile = Untrusted<Pick<User, 'name' | 'face' | 'lang'>>

const USER = 'SELECT users.*, id IN (SELECT user FROM admins) AS admin FROM users'

const text = (value: unknown, max: number) => (typeof value === 'string' ? value.slice(0, max) : '')

export const showUser = ({ login, name, face, lang, created, admin }: UserRow): User => {
  return { login, name, face, lang, since: created, ...(admin && { admin: true as const }) }
}
export const showState = ({ state, rev, state_at }: UserRow): StoredState => {
  return { state: state ? (JSON.parse(state) as SavedState) : null, rev, at: state_at }
}

export class Accounts {
  private readonly store: Store
  private readonly doors = new Doors()
  /** Ответ на незнакомый логин занимает столько же времени, сколько на знакомый. */
  private readonly nobody = hashPassword(newKey())

  constructor(store: Store) {
    this.store = store
  }

  byId(id: number): UserRow | undefined {
    return this.store.one<UserRow>(`${USER} WHERE id = ?`, id)
  }
  byLogin(login: string): UserRow | undefined {
    const key = loginKey(login.normalize('NFKC').trim())
    return this.store.one<UserRow>(`${USER} WHERE key = ?`, key)
  }

  async register(form: Credentials & Profile): Promise<Entry> {
    const login = goodLogin(form.login)
    requireGoodPassword(form.password, login)
    need(!this.byLogin(login), 'login_taken', 409)
    const pass = await hashPassword(form.password)
    const name = cleanLine(form.name, 24) || login
    try {
      const { lastId } = this.store.run(
        'INSERT INTO users (login, key, name, face, lang, pass, created) VALUES (?, ?, ?, ?, ?, ?, ?)',
        login,
        loginKey(login),
        name,
        goodFace(form.face),
        goodLang(form.lang),
        pass,
        Date.now(),
      )
      return { user: this.byId(lastId)!, key: this.openSession(lastId) }
    } catch (error) {
      // Пока считали отпечаток, логин мог занять другой.
      if (error instanceof Error && error.message.includes('UNIQUE')) throw new Fault('login_taken', 409)
      throw error
    }
  }

  async login(form: Credentials, ip: string): Promise<Entry> {
    const login = text(form.login, 60)
    this.doors.knock(login, ip)
    const user = this.byLogin(login)
    const right = await checkPassword(text(form.password, 400), user?.pass ?? (await this.nobody))
    if (!user || !right) throw new Fault('login_bad', 401)
    this.doors.forgive(login, ip)
    return { user, key: this.openSession(user.id) }
  }

  /** Важное действие требует ещё раз назвать пароль. */
  async confirm(user: UserRow, password: unknown, ip: string): Promise<void> {
    this.doors.knock(user.login, ip)
    need(await checkPassword(text(password, 400), user.pass), 'password_bad', 403)
    this.doors.forgive(user.login, ip)
  }

  /** Все устройства выходят. */
  async setPassword(user: UserRow, password: unknown): Promise<void> {
    requireGoodPassword(password, user.login)
    const pass = await hashPassword(password)
    this.store.transaction(() => {
      this.store.run('UPDATE users SET pass = ? WHERE id = ?', pass, user.id)
      this.closeAllSessions(user.id)
    })
  }

  edit(user: UserRow, { name, face, lang }: Profile): UserRow {
    this.store.run(
      'UPDATE users SET name = ?, face = ?, lang = ? WHERE id = ?',
      name === undefined ? user.name : cleanLine(name, 24) || user.login,
      face === undefined ? user.face : goodFace(face),
      lang === undefined ? user.lang : goodLang(lang),
      user.id,
    )
    return this.byId(user.id)!
  }

  /** Возвращает новый номер версии. */
  saveState(user: number, state: SavedState): number {
    const sql = 'UPDATE users SET state = ?, rev = rev + 1, state_at = ? WHERE id = ?'
    this.store.run(sql, JSON.stringify(state), Date.now(), user)
    return this.byId(user)!.rev
  }

  remove(user: number): void {
    this.store.run('DELETE FROM users WHERE id = ?', user)
  }

  openSession(user: number): string {
    const key = newKey()
    const now = Date.now()
    const sql = 'INSERT INTO sessions (hash, user, created, seen) VALUES (?, ?, ?, ?)'
    this.store.run(sql, fingerprint(key), user, now, now)
    return key
  }

  findSession(key: string | undefined): Session | null {
    if (!looksLikeKey(key)) return null
    const hash = fingerprint(key)
    const sql = 'SELECT user, seen FROM sessions WHERE hash = ?'
    const session = this.store.one<{ user: number; seen: number }>(sql, hash)
    if (!session) return null
    const idle = Date.now() - session.seen
    if (idle > SESSION_DAYS * DAY) {
      this.closeSession(hash)
      return null
    }
    const fresh = idle > DAY
    if (fresh) this.store.run('UPDATE sessions SET seen = ? WHERE hash = ?', Date.now(), hash)
    return { user: this.byId(session.user)!, hash, fresh }
  }

  closeSession(hash: string): void {
    this.store.run('DELETE FROM sessions WHERE hash = ?', hash)
  }
  closeAllSessions(user: number): void {
    this.store.run('DELETE FROM sessions WHERE user = ?', user)
  }
  /** Убирает давно забытые сессии. */
  sweep(): void {
    this.store.run('DELETE FROM sessions WHERE seen < ?', Date.now() - SESSION_DAYS * DAY)
  }
}
