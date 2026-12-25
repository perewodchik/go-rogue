// Fox в облаке. Копий сервера несколько, а соединение с Fox живёт в памяти одной: той, что держит поток
// событий. Просьбы, которые попали к другой копии, идут к ней почтой, см. mail.ts.
import { randomUUID } from 'node:crypto'
import type { ServerResponse } from 'node:http'
import type { FoxAction, FoxView } from '@tropa/protocol'
import { fingerprint } from '../../accounts/keys.ts'
import { Fault, need } from '../../fault.ts'
import { EMPTY_VIEW, type FoxDesk } from '../../fox/desk.ts'
import type { Login } from '../../fox/enter.ts'
import type { Address } from '../../fox/Link.ts'
import type { Untrusted } from '../../http/messages.ts'
import { openStream, tell } from '../../http/stream.ts'
import { CloudGuest, type KeptLogins } from './CloudGuest.ts'
import { type Letter, type Reply, seal, sleep, unseal, type Wish } from './letters.ts'
import type { FoxMail } from './mail.ts'

/** Сколько просьба ждёт ответа. */
const PATIENCE = 8000
const LOOK = 150

export interface CloudFoxesParts {
  /** null: Fox выключен. */
  entry: Address | null
  mail: FoxMail
  logins: KeptLogins
  /** Сколько живёт поток событий, прежде чем браузер откроет новый. */
  streamLife: number
}

export class CloudFoxes implements FoxDesk {
  private readonly guests = new Map<string, CloudGuest>()
  private readonly parts: CloudFoxesParts

  constructor(parts: CloudFoxesParts) {
    this.parts = parts
  }

  watch(key: string, res: ServerResponse): void {
    const { entry, streamLife } = this.parts
    let guest: CloudGuest | null = null
    const life = setTimeout(() => void (guest ? guest.retire(res) : res.end()), streamLife)
    openStream(res, () => {
      clearTimeout(life)
      guest?.removePage(res)
    })
    if (entry) guest = this.sit(key, entry, res)
    else tell(res, { ...EMPTY_VIEW, now: Date.now(), status: 'closed', saved: null } satisfies FoxView)
  }
  private sit(key: string, entry: Address, res: ServerResponse): CloudGuest {
    const known = this.guests.get(key)
    if (known && !known.isLeaving) {
      known.addPage(res)
      return known
    }
    this.parts.mail.sweep().catch(console.error)
    const guest = new CloudGuest(key, { ...this.parts, entry }, res)
    this.guests.set(key, guest)
    void guest.done.then(() => {
      if (this.guests.get(key) === guest) this.guests.delete(key)
    })
    return guest
  }

  enter(key: string, login: Login, isKept: boolean): Promise<void> {
    return this.ask(key, { type: 'enter', login, source: isKept ? 'keep' : 'typed' })
  }
  async enterSaved(key: string): Promise<void> {
    const login = await this.parts.logins.read(key)
    if (!login) await this.forget(key)
    need(login, 'fox_off', 409)
    await this.ask(key, { type: 'enter', login, source: 'saved' })
  }
  async forget(key: string): Promise<void> {
    await this.parts.logins.forget(key)
    // Сеанса может и не быть: сам вход уже стёрт.
    await this.ask(key, { type: 'forget' }).catch(() => {})
  }
  async leave(key: string): Promise<void> {
    // Держать сеанс некому: стираем вход сами, чтобы никто его не продолжил.
    await this.ask(key, { type: 'leave' }).catch(() => this.parts.mail.drop(fingerprint(key)))
  }
  act(key: string, action: Untrusted<FoxAction>): Promise<void> {
    return this.ask(key, { type: 'do', action })
  }
  stop(): void {
    for (const { pages } of this.guests.values()) for (const page of pages) page.end()
  }

  private async ask(key: string, wish: Wish): Promise<void> {
    const { entry, mail } = this.parts
    need(entry, 'none', 404)
    const near = this.guests.get(key)
    if (near?.isHolder && !near.isLeaving) return near.perform(wish)
    const [reply, till] = [randomUUID(), Date.now() + PATIENCE]
    const letter: Letter = { ...wish, reply, till }
    const no = await mail.post(fingerprint(key), seal(key, letter))
    need(no !== null, 'fox_off', 409)
    while (Date.now() < till) {
      const answer = await mail.takeAnswer(reply)
      if (answer) {
        const said = unseal<Reply>(key, answer)
        if (said.error) throw new Fault(said.error, said.status)
        return
      }
      await sleep(LOOK)
    }
    await mail.withdraw(no)
    throw new Fault('fox_lost', 409)
  }
}
