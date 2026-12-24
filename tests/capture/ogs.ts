// Вкладка OGS и партия на ней, сервер понарошку: node tests/capture/ogs.ts <old|new> [ширина].
// Снимки лежат в .work/shots/ogs-old и ogs-new, сравнивает их tests/tools/compare.ts.
import { mkdirSync } from 'node:fs'
import type { Browser, Page } from '@playwright/test'
import { serveApp } from '../support/app.ts'
import { keepFonts, NOW, openBrowser, prepare } from '../support/browser.ts'
import { FakeOgs, LOGGED } from '../support/fake-ogs.ts'
import { SIZES } from '../support/sizes.ts'
import { progressAt } from '../support/states.ts'
import { Table } from '../support/table.ts'

type Size = readonly [width: number, height: number]
interface Room {
  browser: Browser
  site: string
  folder: string
  size: Size
}
interface Look {
  isLogged?: boolean
  lang?: string
  height?: number
}

class Shooter {
  readonly page: Page
  readonly ogs: FakeOgs
  private readonly path: string
  constructor(page: Page, ogs: FakeOgs, path: string) {
    this.page = page
    this.ogs = ogs
    this.path = path
  }
  async shoot(name: string): Promise<void> {
    await this.page.evaluate(() => document.fonts.ready)
    await this.page.mouse.move(1, 1)
    await this.page.waitForTimeout(450)
    // Адрес возврата у каждого сервера свой.
    await this.page.evaluate(() => {
      for (const code of document.querySelectorAll('code')) code.textContent = 'http://localhost/'
    })
    await this.page.screenshot({ path: `${this.path}-${name}.png`, animations: 'disabled', caret: 'hide' })
  }
}

async function enter(room: Room, { isLogged = true, lang = 'ru', height }: Look = {}): Promise<Shooter> {
  const [width, own] = room.size
  const context = await room.browser.newContext({
    viewport: { width, height: height ?? own },
    reducedMotion: 'reduce',
  })
  const ogs = new FakeOgs(() => NOW)
  await Promise.all([keepFonts(context), ogs.attach(context)])
  const page = await context.newPage()
  page.setDefaultTimeout(8000)
  await page.clock.setFixedTime(NOW)
  await prepare(page, { state: progressAt(24, 7), lang, chance: 0.37 })
  const kept = isLogged ? LOGGED : { client: '' }
  await page.addInitScript((text) => localStorage.setItem('tropa.ogs', text), JSON.stringify(kept))
  await page.goto(`${room.site}#play/live`)
  await page.addStyleTag({ content: '#fb-open { display: none !important }' })
  await page.getByText('kata-fan').waitFor()
  return new Shooter(page, ogs, `${room.folder}/${lang}-${width}`)
}

async function lobby(room: Room, lang: string): Promise<void> {
  const guest = await enter(room, { isLogged: false, lang, height: 2300 })
  await guest.shoot('login')
  await guest.page.context().close()
  const member = await enter(room, { lang, height: 2300 })
  await member.page.getByText('Spoon').waitFor()
  await member.shoot('quick')
  if (lang === 'ru') {
    await member.page.getByRole('button', { name: 'Найти соперника' }).click()
    await member.page.waitForTimeout(600)
    await member.shoot('seek')
  }
  await member.page.context().close()
}

async function play(room: Room): Promise<void> {
  const player = await enter(room)
  const { page, ogs } = player
  const shoot = (name: string) => player.shoot(name)
  const table = new Table(page)
  const see = (text: string | RegExp) => table.sheet.getByText(text).first().waitFor()
  await page.getByRole('button', { name: /Boris, 9×9/ }).click()
  await see('Ваш ход.')
  await shoot('start')
  await table.tap('ee')
  await see('Ходит Boris.')
  ogs.play(700, [2, 2])
  await see('Ваш ход.')
  await table.tap('gc')
  await see('Ходит Boris.')
  ogs.play(700, [6, 6])
  await see('Ваш ход.')
  await shoot('turn')
  await table.button('Сдаться').click()
  await shoot('resign')
  await table.button('Играть дальше').click()
  ogs.tell(700, 'undo_requested', { move_number: 4, requested_by: 88 })
  await see('Соперник просит вернуть ход.')
  await shoot('undo')
  ogs.change(700, { removed: 'ccaa' })
  ogs.setPhase(700, 'stone removal')
  ogs.tell(700, 'removed_stones', { all_removed: 'ccaa' })
  await see(/Крестиком отмечены/)
  await shoot('count')
  ogs.finish(700, '3.5 points', 'black', 'ccaa')
  await table.sheet.getByRole('heading', { name: 'Победа' }).waitFor()
  await shoot('over')
  await page.context().close()
}

async function watch(room: Room): Promise<void> {
  const viewer = await enter(room, { isLogged: false })
  await viewer.page.getByRole('button', { name: 'Смотреть партию: kata-fan и moyo9' }).click()
  await new Table(viewer.page).sheet.getByText('Вы смотрите партию.').waitFor()
  await viewer.shoot('watch')
  await viewer.page.context().close()
}

async function main(which: 'old' | 'new', filter: string): Promise<void> {
  const folder = `.work/shots/ogs-${which}`
  mkdirSync(folder, { recursive: true })
  const [browser, site] = await Promise.all([openBrowser(), serveApp(which)])
  const failed: string[] = []
  const one = async (size: Size) => {
    const room = { browser, site: site.url, folder, size }
    const jobs = [lobby(room, 'ru'), lobby(room, 'en'), lobby(room, 'zh'), play(room), watch(room)]
    for (const { status, reason } of (await Promise.allSettled(jobs)) as PromiseRejectedResult[])
      if (status === 'rejected')
        failed.push(`${size[0]}: ${String(reason).split('\n').slice(0, 3).join(' ')}`)
  }
  const sizes = SIZES.filter(([width]) => String(width).includes(filter))
  // По две ширины сразу: больше окон, и компьютер начинает опаздывать.
  for (let i = 0; i < sizes.length; i += 2) await Promise.all(sizes.slice(i, i + 2).map(one))
  await browser.close()
  site.close()
  console.log(`${which}: не вышло ${failed.length}\n${failed.join('\n')}`)
  process.exitCode = failed.length ? 1 : 0
}
const [which, filter = ''] = process.argv.slice(2)
await main(which === 'new' ? 'new' : 'old', filter)
