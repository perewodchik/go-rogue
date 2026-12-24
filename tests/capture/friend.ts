// Партия по ссылке на своём сервере: node tests/capture/friend.ts <old|new> [ширина].
// Снимки лежат в .work/shots/friend-old и friend-new, сравнивает их tests/tools/compare.ts.
import { mkdirSync } from 'node:fs'
import type { Browser, Page } from '@playwright/test'
import { closeOgs, keepFonts, openBrowser, prepare } from '../support/browser.ts'
import { startServer } from '../support/server.ts'
import { SIZES } from '../support/sizes.ts'
import { progressAt } from '../support/states.ts'
import { Table } from '../support/table.ts'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click()
/** Номер партии каждый раз другой: на снимке вместо него одно и то же. */
const hideNumber = (page: Page) =>
  page.evaluate(() => {
    for (const code of document.querySelectorAll('code'))
      code.textContent = code.textContent!.replace(/^.*(#g\/).*$/, 'http://localhost/$1abcdefgh')
    for (const time of document.querySelectorAll('time'))
      if (/^\d+:\d\d$/.test(time.textContent!)) time.textContent = '9:59'
  })

const hideFeedback = (page: Page) => page.addStyleTag({ content: '#fb-open { display: none !important }' })

class Visitor {
  readonly page: Page
  private readonly name: string
  constructor(page: Page, name: string) {
    this.page = page
    this.name = name
  }
  get sheet() {
    return this.page.getByRole('complementary').last()
  }
  press(name: string): Promise<void> {
    return this.sheet.getByRole('button', { name, exact: true }).click()
  }
  wait(text: string, timeout = 12_000): Promise<void> {
    return this.sheet.getByText(text, { exact: true }).waitFor({ timeout })
  }
  async shoot(name: string): Promise<void> {
    await this.page.evaluate(() => document.fonts.ready)
    await this.page.waitForTimeout(500)
    await hideNumber(this.page)
    const path = `${this.name}-${name}.png`
    await this.page.screenshot({ path, animations: 'disabled', caret: 'hide' })
  }
}

interface Room {
  browser: Browser
  url: string
  folder: string
  size: readonly [number, number]
}
async function enter({ browser, folder, size, url }: Room, hash: string, name: string): Promise<Visitor> {
  const [width, height] = size
  const context = await browser.newContext({
    viewport: { width, height: hash.startsWith('play') ? 1500 : height },
    reducedMotion: 'reduce',
  })
  await Promise.all([keepFonts(context), closeOgs(context)])
  const page = await context.newPage()
  page.setDefaultTimeout(8000)
  const state = { ...progressAt(24, 7), hero: { name, face: 'hero-c' } }
  await prepare(page, { state, lang: 'ru', chance: 0.37 })
  await page.goto(`${url}#${hash}`)
  await hideFeedback(page)
  return new Visitor(page, `${folder}/${width}`)
}

/** Хозяин выбирает условия и ждёт. */
async function invite(room: Room): Promise<string> {
  const host = await enter(room, 'play/friend', 'Аня')
  const { page } = host
  await page.getByRole('heading', { name: 'Партия с другом' }).waitFor()
  await host.shoot('form')
  await page.getByRole('radio', { name: '13×13' }).click()
  await page.getByRole('button', { name: 'Больше' }).first().click()
  await host.shoot('form-handicap')
  await page.getByRole('radio', { name: 'Чёрные' }).click()
  await button(page, 'Создать ссылку')
  await page.getByRole('heading', { name: 'Отправьте ссылку другу' }).waitFor()
  const link = await page.getByText(/#g\//).innerText()
  await host.shoot('invitation')
  await page.reload()
  await hideFeedback(page)
  await page.getByRole('heading', { name: 'Ваши партии' }).waitFor()
  await host.shoot('list')
  await page.context().close()
  return link.trim().split('#')[1]!
}

/** Стол глазами обоих: приглашение, партия, переписка, подсчёт, итог, реванш. */
async function play(room: Room): Promise<void> {
  const host = await enter(room, 'play/friend', 'Аня')
  await host.page.getByRole('radio', { name: 'Чёрные' }).click()
  await host.page.getByRole('radio', { name: '10 минут' }).click()
  await button(host.page, 'Создать ссылку')
  const link = (await host.page.getByText(/#g\//).innerText()).trim().split('#')[1]!
  const [width, height] = room.size
  await host.page.setViewportSize({ width, height })
  await button(host.page, 'Открыть доску')
  await host.sheet.getByRole('heading', { name: 'Ждём друга' }).waitFor()
  await host.shoot('table-host')
  const guest = await enter(room, link, 'Боря')
  await guest.sheet.getByText('Вы играете белыми').waitFor()
  await guest.shoot('table-guest')
  await guest.press('Сесть за доску')
  await host.wait('Ваш ход.')
  await host.shoot('table-start')
  await guest.shoot('table-start-guest')
  const [black, white] = [new Table(host.page), new Table(guest.page)]
  const moves = ['ee', 'eg', 'dg', 'gc', 'eh', 'fg']
  for (const [i, point] of moves.entries()) {
    await (i % 2 ? white : black).tap(point)
    await (i % 2 ? host : guest).wait('Ваш ход.')
  }
  const watcher = await enter(room, link, 'Вера')
  await watcher.wait('Вы смотрите партию.')
  await host.sheet.getByText('Привет').or(host.sheet.getByLabel('Реплика')).first().waitFor()
  await watcher.shoot('table-watch')
  await host.sheet.getByLabel('Реплика').fill('Привет! Давно не играли, я соскучилась по нашим партиям')
  await host.press('Отправить')
  await guest.sheet.getByText('Привет!').last().waitFor()
  await guest.sheet.getByLabel('Реплика').fill('И я')
  await guest.press('Отправить')
  await host.sheet.getByText('И я').last().waitFor()
  await guest.press('Вернуть ход')
  await host.wait('Соперник просит вернуть ход.', 14_000)
  await host.shoot('table-undo')
  await guest.shoot('table-undo-guest')
  await host.press('Не возвращать')
  await host.wait('Ваш ход.')
  await host.press('Сдаться')
  await host.shoot('table-resign')
  await host.press('Играть дальше')
  await host.press('Пас')
  await guest.sheet.getByText(/Аня пасует/).waitFor()
  await guest.shoot('table-pass')
  await guest.press('Пас')
  await host.sheet.getByRole('button', { name: 'Согласиться' }).waitFor()
  await new Table(host.page).tap('gc')
  await guest.wait('Крестиком отмечены мёртвые камни. Если не так, нажмите на группу.')
  await guest.shoot('table-count')
  await guest.press('Согласиться')
  await host.sheet.getByText(/подтверждает отметки/).waitFor()
  await host.shoot('table-count-agreed')
  await host.press('Согласиться')
  await guest.sheet
    .getByRole('heading')
    .filter({ hasText: /Победа|Не в этот раз/ })
    .waitFor()
  await host.shoot('table-end')
  await guest.shoot('table-end-guest')
  await guest.press('Ещё раз')
  await host.sheet.getByText('Боря зовёт сыграть ещё раз.').waitFor()
  await host.shoot('table-again')
  await guest.sheet.getByRole('heading', { name: 'Ждём соперника' }).waitFor()
  await guest.shoot('table-again-host')
  await Promise.all([host, guest, watcher].map(({ page }) => page.context().close()))
}

async function main(which: 'old' | 'new', filter: string): Promise<void> {
  const folder = `.work/shots/friend-${which}`
  mkdirSync(folder, { recursive: true })
  const [browser, server] = await Promise.all([
    openBrowser(),
    startServer(which === 'old' ? 8193 : 8194, { which }),
  ])
  const failed: string[] = []
  const one = async (size: readonly [number, number]) => {
    try {
      const room = { browser, url: server.url, folder, size }
      await invite(room)
      await play(room)
    } catch (error) {
      failed.push(`${size[0]}: ${(error as Error).message.split('\n').slice(0, 3).join(' ')}`)
    }
  }
  await Promise.all(SIZES.filter(([width]) => String(width).includes(filter)).map(one))
  await browser.close()
  await server.stop()
  console.log(`${which}: не вышло ${failed.length}\n${failed.join('\n')}`)
  process.exitCode = failed.length ? 1 : 0
}
const [which, filter = ''] = process.argv.slice(2)
await main(which === 'new' ? 'new' : 'old', filter)
