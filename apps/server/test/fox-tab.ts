// Вкладка Fox без экрана: наш сервер настоящий, Fox понарошку, см. tests/support/fake-fox.ts.
import type { FoxLogin, FoxView } from '@tropa/protocol'
import { afterAll, afterEach, beforeAll, beforeEach, expect } from 'vitest'
import { FakeFox, FOX_LOGIN } from '../../../tests/support/fake-fox.ts'
import { GAME } from '../src/fox/names.ts'
import { Person } from './person.ts'
import { TestServer } from './server.ts'

export const server = new TestServer()
export let fox: FakeFox
export let tab: Tab

export const startServer = (): Promise<void> => server.start('new', { TROPA_FOX: fox.address })

/** Браузер на вкладке Fox. */
export class Tab {
  readonly person = new Person(server)
  views: FoxView[] = []
  private closing = new AbortController()

  async open(): Promise<this> {
    this.closing = new AbortController()
    this.views = await this.person.follow<FoxView>('/api/fox/events', this.closing.signal)
    await this.until(({ status }) => status === 'off')
    return this
  }
  get now(): FoxView {
    return this.views.at(-1)!
  }
  async until(ready: (view: FoxView) => unknown): Promise<FoxView> {
    await expect
      .poll(() => !!this.views.length && !!ready(this.now), { timeout: 8000, interval: 10 })
      .toBe(true)
    return this.now
  }
  login(login: FoxLogin = FOX_LOGIN) {
    return this.person.post('/api/fox/login', login)
  }
  act(action: object) {
    return this.person.post('/api/fox/do', action)
  }
  async play(match: Parameters<FakeFox['startMatch']>[0] = {}): Promise<this> {
    await this.login()
    await this.until(({ status }) => status === 'on')
    await this.act({ type: 'find', hall: 103 })
    await this.until(({ search }) => search?.till)
    fox.startMatch(match)
    await this.until(({ game }) => game)
    await expect.poll(() => fox.last(GAME.ready)).toBeTruthy()
    return this
  }
  close = (): void => this.closing.abort()
}
/** Свой сервер и свой Fox на файл проверок, новый браузер на каждую. */
export function useFoxTab(): void {
  beforeAll(async () => {
    fox = await FakeFox.open()
    await startServer()
  })
  afterAll(async () => {
    await server.stop()
    await fox.close()
    server.clean()
  })
  beforeEach(async () => {
    fox.seen.length = 0
    fox.isPlaying = false
    fox.refuse.clear()
    fox.ignore.clear()
    tab = await new Tab().open()
  })
  afterEach(async () => {
    await tab.person.post('/api/fox/logout')
    tab.close()
  })
}
