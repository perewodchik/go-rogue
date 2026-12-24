// Сеансы Fox всех, кто пришёл. Живут только в памяти: сервер перезапустили, и входить надо снова.
import type { ServerResponse } from 'node:http'
import type { FoxAction, FoxView } from '@tropa/protocol'
import { need } from '../fault.ts'
import type { Untrusted } from '../http/messages.ts'
import { openStream, tell } from '../http/stream.ts'
import type { Login } from './enter.ts'
import type { FoxLogins } from './FoxLogins.ts'
import { FoxSession } from './FoxSession.ts'
import type { Address } from './Link.ts'

const MOST = 50
/** Страницу закрыли: поиск прекращаем скоро, чтобы партия не началась без игрока. */
const SEARCH_ALONE = 15e3
/** А сеанс держим дольше: за это время можно вернуться. */
const ALONE = 10 * 60e3

interface Guest {
  session: FoxSession | null
  pages: Set<ServerResponse>
  timers: NodeJS.Timeout[]
  isTelling: boolean
  /** Что страницы уже знают: пульс приходит часто, а нового в нём нет. */
  told: string
  /** Под каким именем вход запомнен. */
  saved: string | null
  /** typed: пароль набрали. keep: и просили запомнить, когда подойдёт. saved: взяли запомненный. */
  source: 'typed' | 'keep' | 'saved'
}

const EMPTY: Omit<FoxView, 'now' | 'status' | 'saved'> = {
  step: null,
  flaw: null,
  user: null,
  halls: [],
  search: null,
  missed: null,
  game: null,
}

export class Foxes {
  private readonly entry: Address | null
  private readonly logins: FoxLogins
  private readonly guests = new Map<string, Guest>()

  /** entry: входной сервер Fox. null: Fox здесь выключен. */
  constructor(entry: Address | null, logins: FoxLogins) {
    this.entry = entry
    this.logins = logins
  }

  watch(key: string, res: ServerResponse): void {
    const guest = this.guest(key)
    openStream(res, () => {
      guest.pages.delete(res)
      if (!guest.pages.size) this.leftAlone(key, guest)
    })
    guest.pages.add(res)
    for (const timer of guest.timers.splice(0)) clearTimeout(timer)
    tell(res, this.view(guest))
  }
  /** isKept: запомнить вход, если пароль подойдёт. */
  enter(key: string, login: Login, isKept: boolean): void {
    this.start(key, login, isKept ? 'keep' : 'typed')
  }
  enterSaved(key: string): void {
    const login = this.logins.read(key)
    if (!login) this.forget(key)
    need(login, 'fox_off', 409)
    this.start(key, login, 'saved')
  }
  forget(key: string): void {
    this.logins.forget(key)
    const guest = this.guests.get(key)
    if (!guest) return
    guest.saved = null
    guest.source = 'typed'
    this.changed(guest)
  }
  private start(key: string, login: Login, source: Guest['source']): void {
    need(this.entry, 'none', 404)
    const guest = this.guest(key)
    const isOnline = ({ session }: Guest) => !!session && !session.isOff
    need(isOnline(guest) || [...this.guests.values()].filter(isOnline).length < MOST, 'slow', 429)
    guest.source = source
    guest.session ??= new FoxSession(this.entry, {
      onChange: () => this.changed(guest),
      onVerdict: (checked, isRight) => this.judge(key, guest, checked, isRight),
    })
    guest.session.enter(login)
    if (!guest.pages.size) this.leftAlone(key, guest)
  }
  leave(key: string): void {
    this.guests.get(key)?.session?.leave()
  }
  act(key: string, action: Untrusted<FoxAction>): void {
    const session = this.guests.get(key)?.session
    need(session, 'fox_off', 409)
    session.do(action)
  }
  stop(): void {
    for (const { session, pages, timers } of this.guests.values()) {
      for (const timer of timers) clearTimeout(timer)
      session?.leave()
      for (const page of pages) page.end()
    }
  }

  /** Запоминаем только тот пароль, который подошёл. Запомненный перестал подходить: забываем. */
  private judge(key: string, guest: Guest, login: Login, isRight: boolean): void {
    if (!isRight && guest.source === 'saved') return this.forget(key)
    if (!isRight || guest.source !== 'keep') return
    this.logins.keep(key, login)
    guest.saved = login.name
    guest.source = 'saved'
  }
  private guest(key: string): Guest {
    let guest = this.guests.get(key)
    if (!guest) {
      const saved = this.logins.read(key)?.name ?? null
      guest = {
        session: null,
        pages: new Set(),
        timers: [],
        isTelling: false,
        told: '',
        saved,
        source: 'typed',
      }
      this.guests.set(key, guest)
    }
    return guest
  }
  private view({ session, saved }: Guest): FoxView {
    if (session) return { ...session.view(), saved }
    return { ...EMPTY, now: Date.now(), status: this.entry ? 'off' : 'closed', saved }
  }
  /** Перемен за раз бывает много, а событие одно. */
  private changed(guest: Guest): void {
    if (guest.isTelling) return
    guest.isTelling = true
    queueMicrotask(() => {
      guest.isTelling = false
      const view = this.view(guest)
      const told = JSON.stringify({ ...view, now: 0 })
      if (told === guest.told) return
      guest.told = told
      for (const page of guest.pages) tell(page, view)
    })
  }
  private leftAlone(key: string, guest: Guest): void {
    const { session } = guest
    if (!session || session.isOff) return void this.guests.delete(key)
    const end = () => {
      session.leave()
      this.guests.delete(key)
    }
    guest.timers.push(
      setTimeout(() => session.stopSearch(), SEARCH_ALONE).unref(),
      setTimeout(end, ALONE).unref(),
    )
  }
}
