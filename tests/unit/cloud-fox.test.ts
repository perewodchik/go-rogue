// Fox в облаке: соединение держит одна копия, просьбы приходят к любой, а поток то и дело обрывается.
import { createHash } from 'node:crypto'
import type { FoxView } from '@tropa/protocol'
import { afterEach, beforeEach, expect, test } from 'vitest'
import { GAME, HALLS } from '../../apps/server/src/fox/names.ts'
import { newBrowser, startCopy } from '../support/cloud.ts'
import { FakeFox, FOX_LOGIN } from '../support/fake-fox.ts'
import { MemoryFoxMail } from '../support/memory-fox-mail.ts'
import { MemoryLedger } from '../support/memory-ledger.ts'

let fox: FakeFox
let mail: MemoryFoxMail
let copies: string[]
let tab: Tab

/** Вкладка: поток закрыли, открывает новый, каждый раз у следующей копии. */
class Tab {
  readonly browser = newBrowser()
  readonly seen: FoxView[] = []
  streams = 0
  /** Какая копия держит поток. */
  at = 0
  private isOpen = true
  private stop = () => {}

  async live(): Promise<void> {
    while (this.isOpen) {
      this.at = this.streams++ % copies.length
      const stream = await this.browser.watch<FoxView>(`${copies[this.at]}/api/fox/events`)
      this.stop = stream.close
      const timer = setInterval(() => {
        const view = stream.last()
        if (view && view !== this.now) this.seen.push(view)
      }, 5)
      await stream.ended
      clearInterval(timer)
      await new Promise((done) => setTimeout(done, 100))
    }
  }
  get now(): FoxView | undefined {
    return this.seen.at(-1)
  }
  /** copy: 0 просит у той копии, где поток, 1 у соседней. */
  ask(path: string, body: object, copy = 1) {
    const url = copies[(this.at + copy) % copies.length]
    return this.browser.ask<{ error?: string }>(`${url}/api/fox/${path}`, body)
  }
  async until(ready: (view: FoxView) => unknown): Promise<FoxView> {
    await expect.poll(() => !!this.now && !!ready(this.now), { timeout: 12_000, interval: 10 }).toBe(true)
    return this.now!
  }
  /** Поток порвался без предупреждения. */
  tear = (): void => this.stop()
  close(): void {
    this.isOpen = false
    this.stop()
  }
}

async function start(streamLife: number): Promise<void> {
  const [host, port] = fox.address.split(':')
  const parts = { fox: { entry: { host: host!, port: Number(port) }, mail }, streamLife }
  const ledger = new MemoryLedger()
  copies = await Promise.all([startCopy(ledger, parts), startCopy(ledger, parts)])
  tab = new Tab()
  void tab.live()
  await tab.until(({ status }) => status === 'off')
}
beforeEach(async () => {
  fox = await FakeFox.open()
  mail = new MemoryFoxMail()
})
afterEach(async () => {
  tab.close()
  await fox.close()
})
async function enter(more: object = {}): Promise<void> {
  expect((await tab.ask('login', { ...FOX_LOGIN, ...more })).status).toBe(200)
  await tab.until(({ status }) => status === 'on')
}
async function play(): Promise<void> {
  await enter()
  await tab.ask('do', { type: 'find', hall: 103 })
  await tab.until(({ search }) => search?.till)
  fox.startMatch()
  await tab.until(({ game }) => game)
  // Соперник мог найтись в миг обрыва: тогда партия приходит уже начатой.
  await expect.poll(() => fox.last(GAME.ready) ?? fox.last(GAME.snapshot)).toBeTruthy()
}

test('вход, поиск и ходы через копию, у которой нет соединения', { timeout: 30_000 }, async () => {
  await start(60_000)
  await tab.ask('login', { ...FOX_LOGIN, password: 'nope' })
  await tab.until(({ flaw }) => flaw === 'password')
  expect(await tab.ask('do', { type: 'find', hall: 103 })).toMatchObject({ status: 409, error: 'fox_off' })
  await play()
  // Отказ доходит до того, кто просил.
  expect(await tab.ask('do', { type: 'move', k: 3, p: 'cd' })).toMatchObject({ status: 409, error: 'stale' })
  expect((await tab.ask('do', { type: 'move', k: 0, p: 'cd' })).status).toBe(200)
  await tab.until(({ game }) => game!.moves.length === 1 && !game!.busy)
  fox.play(4, 4)
  await tab.until(({ game }) => game!.moves.length === 2)
  expect((await tab.ask('do', { type: 'move', k: 2, p: 'gg' }, 0)).status).toBe(200)
  await tab.until(({ game }) => game!.moves.length === 3)
  await tab.ask('logout', {})
  await tab.until(({ status }) => status === 'off')
  expect(fox.logins).toBe(2)
  await expect.poll(() => [...mail.rows.values()].map(({ box }) => box)).toEqual([null])
  expect(mail.letters).toEqual([])
  // В базе ни пароля, ни его MD5, ни имени.
  const secret = createHash('md5').update(FOX_LOGIN.password).digest('hex')
  const open = mail.written.map((text) => Buffer.from(text, 'base64').toString('latin1')).join('')
  for (const word of [FOX_LOGIN.name, FOX_LOGIN.password, secret])
    expect(mail.written.join('') + open).not.toContain(word)
})

test(
  'поток обрывается посреди партии: ходы не теряются, двух входов сразу нет',
  { timeout: 90_000 },
  async () => {
    await start(2500)
    await play()
    const { id } = tab.now!.game!
    const from = tab.seen.length
    const points = Array.from({ length: 9 }, (_, i) => [i, 0] as const)
    for (const [i, [x, y]] of points.entries()) {
      const p = String.fromCharCode(97 + x, 97 + y)
      const answer = await tab.ask('do', { type: 'move', k: i * 2, p }, i % 2)
      expect(answer, `ход ${i}`).toMatchObject({ status: 200 })
      await tab.until(({ game }) => game!.moves.length === i * 2 + 1)
      fox.play(x, y + 1)
      await tab.until(({ game }) => game!.moves.length === i * 2 + 2 && !game!.busy)
      await new Promise((done) => setTimeout(done, 600))
    }
    expect(tab.streams).toBeGreaterThan(3)
    expect(fox.logins).toBeGreaterThan(3)
    expect(fox.doubles).toBe(0)
    // Человек обрывов не видит: партия та же, связь на месте.
    const during = tab.seen.slice(from)
    expect(new Set(during.map(({ game }) => game?.id))).toEqual(new Set([id]))
    expect(new Set(during.map(({ status }) => status))).toEqual(new Set(['on']))
    await tab.ask('do', { type: 'resign' })
    await tab.until(({ game }) => game!.phase === 'end')
    // Итог остаётся и после следующего обрыва.
    const { streams } = tab
    await expect.poll(() => tab.streams, { timeout: 8000 }).toBeGreaterThan(streams + 1)
    await tab.until(({ status, game }) => status === 'on' && game?.result?.winner === 'W' && game.id === id)
  },
)

test(
  'связь порвалась без предупреждения: партия возвращается у другой копии',
  { timeout: 30_000 },
  async () => {
    await start(60_000)
    await play()
    await tab.ask('do', { type: 'move', k: 0, p: 'cc' })
    await tab.until(({ game }) => game!.moves.length === 1)
    tab.tear()
    fox.playSilently(4, 4)
    const { game } = await tab.until(({ game }) => game!.moves.length === 2)
    expect(game).toMatchObject({ turn: 'B', busy: null, moves: [{ p: 'cc' }, { p: 'ee' }] })
    expect(fox.doubles).toBe(0)
    // Партия кончилась, пока нас не было.
    fox.isPlaying = false
    tab.tear()
    await tab.until(({ game }) => game?.phase === 'end' && game.result?.by === 'other')
  },
)

test(
  'копия замерла, не отдав сеанс: через несколько секунд его берёт другая',
  { timeout: 30_000 },
  async () => {
    await start(60_000)
    await play()
    const [row] = mail.rows.values()
    // Так выглядит замершая копия: держит сеанс и молчит.
    Object.assign(row!, { holder: 'frozen', seen: Date.now() })
    await expect.poll(() => row!.holder !== 'frozen', { timeout: 12_000 }).toBe(true)
    await tab.until(({ status, game }) => status === 'on' && game?.phase === 'play')
    expect(fox.doubles).toBe(0)
  },
)

test('поиск продолжается после обрыва, запомненный вход виден всем копиям', { timeout: 30_000 }, async () => {
  await start(60_000)
  await enter({ keep: true })
  await tab.until(({ saved }) => saved === FOX_LOGIN.name)
  await tab.ask('do', { type: 'find', hall: 100 })
  await tab.until(({ search }) => search?.till)
  const { length } = fox.seen
  tab.tear()
  const again = () =>
    fox.seen.slice(length).some(({ id, message }) => id === HALLS.search && message.number(1) === 100)
  await expect.poll(again, { timeout: 8000 }).toBe(true)
  await tab.ask('logout', {})
  await tab.until(({ status, saved }) => status === 'off' && saved === FOX_LOGIN.name)
  expect((await tab.ask('login', { saved: true })).status).toBe(200)
  await tab.until(({ status }) => status === 'on')
  await tab.ask('logout', {})
  await tab.ask('forget', {})
  await tab.until(({ status, saved }) => status === 'off' && !saved)
  expect((await tab.ask('login', { saved: true })).error).toBe('fox_off')
})

test('вторая вкладка у другой копии видит то же и второй раз не входит', { timeout: 30_000 }, async () => {
  await start(60_000)
  await play()
  const url = `${copies[(tab.at + 1) % 2]}/api/fox/events`
  const second = await tab.browser.watch<FoxView>(url)
  await expect.poll(() => second.last()?.game?.phase, { timeout: 8000 }).toBe('play')
  fox.play(1, 1)
  await tab.ask('do', { type: 'move', k: 0, p: 'cc' })
  await expect.poll(() => second.last()?.game?.moves.length, { timeout: 8000 }).toBeGreaterThan(0)
  expect(fox.logins).toBe(1)
})

test('без входа базу спрашивают редко', { timeout: 15_000 }, async () => {
  await start(60_000)
  mail.asked = 0
  await new Promise((done) => setTimeout(done, 4500))
  expect(mail.asked).toBeLessThanOrEqual(4)
})
