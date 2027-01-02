// История и записи: список по 30, просмотр по адресу, файл SGF, игра с любого хода.
import { expect, test, type Browser, type Page } from '@playwright/test'
import { closeOgs, keepFonts, prepare } from '../support/browser.ts'
import { botGame, ODD_SGF, SGF, upload } from '../support/records.ts'
import { portFor, startServer, type OwnServer } from '../support/server.ts'
import { STATES } from '../support/states.ts'
import { Table } from '../support/table.ts'

let server: OwnServer
test.beforeAll(async ({}, info) => {
  server = await startServer(portFor(info))
})
test.afterAll(() => server.stop())

const PASSWORD = 'тихий пруд 81'
const state = STATES.at(-1)!.state
async function device(browser: Browser, hash: string, saved: object | null = state): Promise<Page> {
  const context = await browser.newContext({ reducedMotion: 'reduce', locale: 'ru-RU' })
  await keepFonts(context)
  await closeOgs(context)
  const page = await context.newPage()
  await prepare(page, { lang: 'ru', state: saved })
  await page.goto(`${server.url}#${hash}`)
  return page
}
async function register(page: Page, login: string): Promise<void> {
  await page.getByRole('radio', { name: 'Регистрация' }).click()
  await page.getByLabel('Логин').fill(login)
  await page.getByLabel('Пароль', { exact: true }).fill(PASSWORD)
  await page.getByRole('button', { name: 'Создать аккаунт', exact: true }).click()
  await expect(page.getByRole('heading', { name: login })).toBeVisible()
}
const open = (page: Page, hash: string) => page.evaluate((to) => void (location.hash = to), hash)

test('А-3 А-4 сорок партий приходят по 30, запись открывается у другого человека', async ({ browser }) => {
  const now = Date.now()
  const page = await device(browser, 'me/login')
  await register(page, 'sveta-many')
  // Партии сыграны на другом устройстве: в этом браузере их нет, есть только на сервере.
  const sent = await page.evaluate(
    async (games) => {
      for (const game of games) {
        const body = JSON.stringify(game)
        const headers = { 'Content-Type': 'application/json' }
        const answer = await fetch('api/history', { method: 'POST', headers, body })
        if (!answer.ok) return answer.status
      }
      return 200
    },
    Array.from({ length: 40 }, (_, k) => botGame(k, now - (k + 1) * 60_000)),
  )
  expect(sent).toBe(200)
  await open(page, 'me/games')
  const rows = page.getByRole('main').getByRole('listitem')
  await expect(rows).toHaveCount(30)
  await page.getByRole('button', { name: 'Показать ещё' }).click()
  await expect(rows).toHaveCount(40)
  await expect(page.getByRole('button', { name: 'Показать ещё' })).toHaveCount(0)

  await rows.first().getByRole('button').first().click()
  await expect(new Table(page).sheet.getByText('Ход 0 из 8')).toBeVisible()
  const id = page.url().split(/[#/]g\//)[1]!
  // О скопированной ссылке говорит всплывающая строка, на лист она текста не добавляет.
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write'])
  await new Table(page).button('Скопировать ссылку').click()
  const toast = page.getByText(/^Ссылка скопирована/)
  await expect(toast).toBeInViewport({ ratio: 1 })
  await expect(new Table(page).sheet.getByText(/^Ссылка скопирована/)).toHaveCount(0)
  await expect(toast).toBeHidden()
  await new Table(page).button('Готово').click()
  await expect(rows.first()).toBeVisible()

  const stranger = await device(browser, `g/${id}`)
  const sheet = new Table(stranger).sheet
  await expect(sheet.getByText('sveta-many')).toBeVisible()
  await expect(sheet.getByText('Нао', { exact: true })).toBeVisible()
  await expect(sheet.getByText(/Вы 45/)).toHaveCount(0) // «Вы» здесь не этот человек
  await new Table(stranger).button('Готово').click()
  await expect(stranger).toHaveURL(/[#/]play\/friend$/)
})

test('Л-16 файл SGF: ползунок, клавиши, игра с любого хода, строка в истории', async ({ browser }) => {
  const page = await device(browser, 'me/games')
  const table = new Table(page)
  const file = page.locator('input[type=file]')
  await file.setInputFiles(upload('не запись'))
  await expect(page.getByText('Это не похоже на запись SGF')).toBeVisible()
  await file.setInputFiles(upload(SGF))
  const { sheet } = table
  for (const text of ['Honinbo', '9 дан', 'Белые', '3 кю', 'Коми 6,5', 'Фора 2 камня'])
    await expect(sheet.getByText(text, { exact: true })).toBeVisible()
  await expect(sheet.getByText('Белые выиграли, разница 2,5')).toBeVisible()

  await expect(sheet.getByText('Ход 0 из 7')).toBeVisible()
  await table.button('Ход вперёд').click()
  await expect(sheet.getByText('Ход 1 из 7')).toBeVisible()
  await table.board.focus()
  await page.keyboard.press('End')
  await expect(sheet.getByText('Ход 7 из 7')).toBeVisible()
  await page.keyboard.press('ArrowLeft')
  await page.keyboard.press('ArrowLeft')
  await expect(sheet.getByText('Ход 5 из 7, пас')).toBeVisible()
  await page.keyboard.press('Home')
  await expect(sheet.getByText('Ход 0 из 7')).toBeVisible()
  await sheet.getByRole('slider', { name: 'Ход' }).fill('3')
  await expect(sheet.getByText('Ход 3 из 7')).toBeVisible()

  await table.button(/^Доиграть отсюда/).click()
  await expect(sheet.getByText('Ход 3 из записи')).toBeVisible()
  await expect(table.button('Пас')).toBeEnabled()

  await page.getByRole('button', { name: 'Выйти' }).click()
  await open(page, 'me/games')
  await expect(page.getByRole('main').getByText('Honinbo – Белые')).toBeVisible()
})

test('Л-16 невозможный ход из записи встаёт на доску', async ({ browser }) => {
  const page = await device(browser, 'me/games')
  await page.locator('input[type=file]').setInputFiles(upload(ODD_SGF))
  const table = new Table(page)
  // Клавиша раньше стола ушла бы в пустоту.
  await expect(table.sheet.getByText(/^Ход \d из 5$/)).toBeVisible()
  await page.keyboard.press('End')
  await expect(table.sheet.getByText('Ход 5 из 5')).toBeVisible()
  await table.button('Готово').click()
  await expect(page.getByText('Открыть файл SGF')).toBeVisible()
})

test('А-4 нет такой партии', async ({ browser }) => {
  const page = await device(browser, 'g/abcdefgh')
  await expect(page.getByRole('heading', { name: 'Такой партии нет' })).toBeVisible()
  await new Table(page).button('К партиям').click()
  await expect(page).toHaveURL(/[#/]play\/friend$/)
})
