// Один браузер на Fox в этой копии сервера. Либо копия держит его сеанс, либо пересказывает,
// что происходит у той, которая держит, и ждёт, не освободится ли место.
import { randomUUID } from 'node:crypto'
import type { ServerResponse } from 'node:http'
import type { FoxView } from '@tropa/protocol'
import { Fault, need } from '../../fault.ts'
import { EMPTY_VIEW, type LoginSource } from '../../fox/desk.ts'
import type { Login } from '../../fox/enter.ts'
import { FoxSession } from '../../fox/FoxSession.ts'
import type { Address } from '../../fox/Link.ts'
import { fingerprint } from '../../accounts/keys.ts'
import { tell } from '../../http/stream.ts'
import { type Box, type Letter, type Reply, seal, sleep, unseal, type Wish } from './letters.ts'
import type { FoxMail, FoxState } from './mail.ts'

/** Как часто заглядывать в почту: пока человек на Fox и пока он ещё не вошёл. */
const LOOK_ALIVE = 400
const LOOK_IDLE = 2000
/** Как часто напоминать остальным, что сеанс здесь. */
const REMIND = 2000
/** Столько секунд вход ждёт возвращения. С начатой партией дольше: в неё надо успеть вернуться. */
const LIFE = 60
const LIFE_IN_GAME = 600
/** Сколько действие ждёт, пока новая копия войдёт на Fox. */
const READY = 6000
/** Столько переход в новую копию не показываем: обычно он занимает секунду, а просьбы его дождутся. */
const CALM = 5000
/** Сколько ждать ответа на отправленный ход, прежде чем закрыть связь. */
const LAST_WORD = 1500

/** Запомненные входы. Меняются они через общий журнал. */
export interface KeptLogins {
  read(key: string): Promise<Login | null>
  keep(key: string, login: Login): Promise<void>
  forget(key: string): Promise<void>
}
export interface CloudFoxParts {
  entry: Address
  mail: FoxMail
  logins: KeptLogins
}

export class CloudGuest {
  readonly pages = new Set<ServerResponse>()
  isHolder = false
  /** Уходит. Следующую вкладку этого браузера возьмёт новый CloudGuest. */
  isLeaving = false
  /** Готово, когда сеанс отдан. */
  readonly done: Promise<void>
  private session: FoxSession | null = null
  private saved: string | null = null
  private source: LoginSource = 'typed'
  private isResumed = false
  private calmTill = 0
  private isTelling = false
  private isDirty = false
  private told = ''
  private farView: FoxView | null = null
  /** Что оставить следующему. Появляется, когда связь с Fox уже закрыта. */
  private last: FoxState | null = null
  private remindedAt = 0
  private wake = () => {}
  private readonly holder = randomUUID()
  private readonly browser: string
  private readonly key: string
  private readonly parts: CloudFoxParts

  constructor(key: string, parts: CloudFoxParts, page: ServerResponse) {
    this.key = key
    this.browser = fingerprint(key)
    this.parts = parts
    this.pages.add(page)
    this.done = this.live().catch(console.error)
  }

  // Вкладки

  addPage(page: ServerResponse): void {
    this.pages.add(page)
    const view = this.isHolder ? this.view() : this.farView
    if (view) tell(page, { ...view, now: Date.now() })
  }
  /** Страницу закрыли. Копию могут остановить сразу, поэтому связь с Fox закрываем, ничего не дожидаясь. */
  removePage(page: ServerResponse): void {
    this.pages.delete(page)
    if (this.pages.size || this.isLeaving) return
    this.isLeaving = true
    this.cut()
    this.wake()
  }
  /** Поток пора закрыть: сначала прощаемся с Fox и отдаём сеанс, чтобы два входа не встретились. */
  async retire(page: ServerResponse): Promise<void> {
    if (this.pages.size === 1 && this.pages.has(page)) {
      this.isLeaving = true
      this.wake()
      await this.done
    }
    page.end()
  }

  // Жизнь сеанса

  private async live(): Promise<void> {
    this.saved = (await this.parts.logins.read(this.key).catch(() => null))?.name ?? null
    while (!this.isLeaving) {
      try {
        await (this.isHolder ? this.tend() : this.claim())
      } catch (error) {
        console.error(new Date().toISOString(), 'Почта Fox', error)
      }
      if (!this.isLeaving && !this.isDirty) await this.nap()
    }
    if (!this.isHolder) return
    const till = Date.now() + LAST_WORD
    while (this.session?.isBusy && Date.now() < till) await sleep(50)
    this.cut()
    await this.parts.mail.release(this.browser, this.holder, this.last!)
  }
  private nap(): Promise<void> {
    const isAlive = this.isHolder ? !!this.session && !this.session.isOff : !!this.farView?.user
    return new Promise((done) => {
      const timer = setTimeout(done, isAlive ? LOOK_ALIVE : LOOK_IDLE)
      this.wake = () => {
        clearTimeout(timer)
        done()
      }
    })
  }

  private async claim(): Promise<void> {
    const { isMine, box, view } = await this.parts.mail.claim(this.browser, this.holder)
    if (!isMine) return this.repeat(view)
    this.isHolder = true
    // Страница ушла, пока мы брали сеанс: на Fox не входим, вход остаётся следующему.
    if (this.isLeaving) return void (this.last ??= this.untouched(box, view))
    if (box) this.resume(box)
    this.changed()
  }
  private untouched(box: string | null, view: string | null): FoxState {
    const isPlaying = box && unseal<Box>(this.key, box).game?.phase === 'play'
    return { box, view: view ?? this.sealedView(), life: isPlaying ? LIFE_IN_GAME : LIFE }
  }
  private resume(box: string): void {
    try {
      const { source, ...carry } = unseal<Box>(this.key, box)
      this.calmTill = Date.now() + CALM
      setTimeout(() => this.changed(), CALM).unref()
      this.source = source
      this.isResumed = true
      this.session = this.newSession()
      this.session.resume(carry)
    } catch (error) {
      console.error(new Date().toISOString(), 'Сеанс Fox не продолжить', error)
    }
  }
  /** Сеанс держит другая копия: показываем то, что показывает она. */
  private repeat(view: string | null): void {
    if (!view) return
    this.farView = unseal<FoxView>(this.key, view)
    const told = JSON.stringify({ ...this.farView, now: 0 })
    if (told === this.told) return
    this.told = told
    for (const page of this.pages) tell(page, { ...this.farView, now: Date.now() })
  }

  private async tend(): Promise<void> {
    const isTime = this.isDirty || Date.now() - this.remindedAt > REMIND
    const state = isTime ? this.state() : null
    if (state) [this.isDirty, this.remindedAt] = [false, Date.now()]
    const letters = await this.parts.mail.tend(this.browser, this.holder, state)
    if (letters) for (const letter of letters) void this.take(letter)
    else this.giveUp()
  }
  /** Сеанс уже у другого: копия надолго замирала. Молча уходим с Fox. */
  private giveUp(): void {
    this.isHolder = this.isDirty = this.isResumed = false
    this.told = ''
    const { session } = this
    this.session = null
    session?.leave()
  }

  private state(): FoxState {
    const carry = this.session?.carry()
    const box: Box | null = carry ? { ...carry, source: this.source } : null
    const isPlaying = carry?.game?.phase === 'play'
    return {
      box: box && seal(this.key, box),
      view: this.sealedView(),
      life: isPlaying ? LIFE_IN_GAME : LIFE,
    }
  }
  private cut(): void {
    if (!this.isHolder || this.last) return
    this.last = this.state()
    this.session?.leave()
  }

  // Что видят вкладки

  private view(): FoxView {
    const { session, saved } = this
    if (session) {
      const view = session.view()
      const isCalm = this.isResumed && view.status === 'lost' && Date.now() < this.calmTill
      return { ...view, saved, status: isCalm ? 'on' : view.status }
    }
    return { ...EMPTY_VIEW, now: Date.now(), status: 'off', saved }
  }
  private sealedView = (): string => seal(this.key, this.view())
  /** Перемен за раз бывает много, а событие одно. */
  private changed(): void {
    if (this.isTelling || this.last) return
    this.isTelling = true
    queueMicrotask(() => {
      this.isTelling = false
      if (!this.isHolder || this.last) return
      if (this.session?.view().status !== 'lost') this.isResumed = false
      const view = this.view()
      const told = JSON.stringify({ ...view, now: 0 })
      if (told === this.told) return
      this.told = told
      for (const page of this.pages) tell(page, view)
      this.isDirty = true
      this.wake()
    })
  }

  // Просьбы

  private async take(text: string): Promise<void> {
    const letter = unseal<Letter>(this.key, text)
    if (letter.till < Date.now()) return
    const reply: Reply = await this.perform(letter).then(
      () => ({ error: null }),
      (error: unknown) => {
        if (error instanceof Fault) return { error: error.code, status: error.status }
        console.error(new Date().toISOString(), 'Fox', error)
        return { error: 'server', status: 500 }
      },
    )
    await this.parts.mail.answer(letter.reply, seal(this.key, reply)).catch(console.error)
  }
  async perform(wish: Wish): Promise<void> {
    if (wish.type === 'leave') this.session?.leave()
    else if (wish.type === 'forget') this.forgetSaved()
    else if (wish.type === 'enter') {
      need(!this.last, 'fox_lost', 409)
      this.source = wish.source
      this.session ??= this.newSession()
      this.session.enter(wish.login)
    } else {
      const till = Date.now() + READY
      while (this.isResumed && !this.last && Date.now() < till) await sleep(50)
      need(!this.last, 'fox_lost', 409)
      need(this.session, 'fox_off', 409)
      this.session.do(wish.action)
    }
  }
  private forgetSaved(): void {
    this.saved = null
    if (this.source === 'saved') this.source = 'typed'
    this.changed()
  }

  private newSession(): FoxSession {
    return new FoxSession(this.parts.entry, {
      onChange: () => this.changed(),
      onVerdict: (login, isRight) => void this.judge(login, isRight).catch(console.error),
    })
  }
  /** Запоминаем только тот пароль, который подошёл. Запомненный перестал подходить: забываем. */
  private async judge(login: Login, isRight: boolean): Promise<void> {
    if (!isRight && this.source === 'saved') {
      this.forgetSaved()
      return this.parts.logins.forget(this.key)
    }
    if (!isRight || this.source !== 'keep') return
    this.saved = login.name
    this.source = 'saved'
    this.changed()
    await this.parts.logins.keep(this.key, login)
  }
}
