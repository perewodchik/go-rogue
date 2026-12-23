// Партия по ссылке: два игрока и зритель в разных окнах, свой сервер с пустой базой.
import { expect, test, type Browser, type Page } from '@playwright/test'
import { closeOgs, keepFonts, prepare } from '../support/browser.ts'
import { startServer, type OwnServer } from '../support/server.ts'
import { Table } from '../support/table.ts'

let server: OwnServer
test.beforeAll(async ({}, info) => {
  server = await startServer(8160 + info.workerIndex)
})
test.afterAll(() => server.stop())

async function visitor(browser: Browser, url: string): Promise<Page> {
  const context = await browser.newContext({ reducedMotion: 'reduce', locale: 'ru-RU' })
  await keepFonts(context)
  await closeOgs(context)
  const page = await context.newPage()
  await prepare(page, { lang: 'ru' })
  await page.goto(url)
  return page
}

async function invite(host: Page, name: string): Promise<string> {
  await host.getByRole('radio', { name: 'Чёрные' }).click()
  await host.getByLabel('Ваше имя').fill(name)
  await host.getByRole('button', { name: 'Создать ссылку' }).click()
  await expect(host.getByRole('heading', { name: 'Отправьте ссылку другу' })).toBeVisible()
  return (await host.getByText(/#g\//).innerText()).trim()
}

async function sit(guest: Page, name: string): Promise<void> {
  await expect(guest.getByText('Вы играете белыми')).toBeVisible()
  await guest.getByLabel('Как вас называть').fill(name)
  await new Table(guest).button('Сесть за доску').click()
}

test('Л-1 Л-3 Л-4 Л-5 Л-7 Л-8 Л-9 Л-10 партия по ссылке от приглашения до реванша', async ({ browser }) => {
  const host = await visitor(browser, `${server.url}#play/friend`)
  const link = await invite(host, 'Аня')
  const guest = await visitor(browser, link)
  await sit(guest, 'Боря')
  const [black, white] = [new Table(host), new Table(guest)]
  await expect(black.sheet.getByText('Ваш ход.')).toBeVisible()
  await expect(white.sheet.getByText('Аня за доской. Партия началась.')).toBeVisible()

  const watcher = await visitor(browser, link)
  await expect(new Table(watcher).sheet.getByText('Вы смотрите партию.')).toBeVisible()
  await expect(black.sheet.getByText('Смотрят: 1')).toBeVisible()

  for (const [table, other, point] of [
    [black, white, 'cc'],
    [white, black, 'gg'],
    [black, white, 'cg'],
    [white, black, 'gc'],
  ] as const) {
    await table.tap(point)
    await expect(other.sheet.getByText('Ваш ход.')).toBeVisible()
  }

  await white.button('Вернуть ход').click()
  await expect(black.sheet.getByText('Соперник просит вернуть ход.')).toBeVisible()
  await black.button('Не возвращать').click()
  await expect(white.sheet.getByText('Соперник не согласился вернуть ход.')).toBeVisible()

  await black.sheet.getByLabel('Реплика').fill('Привет')
  await black.button('Отправить').click()
  await expect(white.sheet.getByText('Привет')).toBeVisible()
  await expect(new Table(watcher).sheet.getByText('Привет')).toHaveCount(0)

  await black.button('Пас').click()
  await expect(white.button('Пас')).toBeEnabled()
  await white.button('Пас').click()
  await expect(black.button('Согласиться')).toBeVisible()
  await black.button('Согласиться').click()
  await white.button('Согласиться').click()
  await expect(white.sheet.getByRole('heading', { name: 'Победа' })).toBeVisible()
  await expect(black.sheet.getByRole('heading', { name: 'Не в этот раз' })).toBeVisible()

  await black.button('Ещё раз').click()
  await expect(white.sheet.getByText('Аня зовёт сыграть ещё раз.')).toBeVisible()
  await white.button('Сесть за доску').click()
  await expect(white.sheet.getByText('Ваш ход.')).toBeVisible() // цвета поменялись
})

test('Л-5 сервер перезапустили посреди партии, она продолжилась', async ({ browser }) => {
  const host = await visitor(browser, `${server.url}#play/friend`)
  const guest = await visitor(browser, await invite(host, 'Аня'))
  await sit(guest, 'Боря')
  const [black, white] = [new Table(host), new Table(guest)]
  await black.tap('ee')
  await expect(white.sheet.getByText('Ваш ход.')).toBeVisible()
  const port = Number(new URL(server.url).port)
  await server.stop()
  server = await startServer(port, { keep: true })
  await expect(async () => {
    await white.tap('cc')
    await expect(black.sheet.getByText('Ваш ход.')).toBeVisible({ timeout: 2000 })
  }).toPass({ timeout: 25_000 })
})

test('Л-7 отмена приглашения и чужая ссылка', async ({ browser }) => {
  const host = await visitor(browser, `${server.url}#play/friend`)
  const link = await invite(host, 'Аня')
  await host.getByRole('button', { name: 'Отменить приглашение' }).click()
  await expect(host.getByRole('button', { name: 'Создать ссылку' })).toBeVisible()
  const guest = await visitor(browser, link)
  await expect(guest.getByRole('heading', { name: /Такой партии нет|Партии не было/ })).toBeVisible()
})
