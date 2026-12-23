// Аккаунт: свой сервер с пустой базой, два устройства одного человека.
import { expect, test, type Browser, type Page } from '@playwright/test'
import { closeOgs, keepFonts, prepare } from '../support/browser.ts'
import { startServer, type OwnServer } from '../support/server.ts'
import { STATES } from '../support/states.ts'

let server: OwnServer
test.beforeAll(async ({}, info) => {
  server = await startServer(8160 + info.workerIndex)
})
test.afterAll(() => server.stop())

const PASSWORD = 'тихий пруд 81'
const someProgress = STATES.at(-1)!.state

async function device(browser: Browser, state: object | null = null): Promise<Page> {
  const context = await browser.newContext({ reducedMotion: 'reduce', locale: 'ru-RU' })
  await keepFonts(context)
  await closeOgs(context)
  const page = await context.newPage()
  await prepare(page, { lang: 'ru', state })
  await page.goto(`${server.url}#me`)
  return page
}
const press = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click()

async function register(page: Page, login: string): Promise<void> {
  await page.getByRole('radio', { name: 'Регистрация' }).click()
  await page.getByLabel('Логин').fill(login)
  await page.getByLabel('Имя', { exact: true }).fill('Света')
  await page.getByLabel('Пароль', { exact: true }).fill(PASSWORD)
  await press(page, 'Создать аккаунт')
  await expect(page.getByText(`Логин: ${login}`)).toBeVisible()
}
async function login(page: Page, name: string, password = PASSWORD): Promise<void> {
  await page.getByLabel('Логин').fill(name)
  await page.getByLabel('Пароль', { exact: true }).fill(password)
  await press(page, 'Войти')
}
const savedState = (page: Page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem('tropa.v1') ?? '{}') as { done?: object })

test('А-5 А-7 регистрация с прогрессом, вход на втором устройстве, ошибки у полей', async ({ browser }) => {
  const home = await device(browser, someProgress)
  await home.getByRole('radio', { name: 'Регистрация' }).click()
  await home.getByLabel('Логин').fill('ab')
  await press(home, 'Создать аккаунт')
  await expect(home.getByText('Нужно хотя бы 3 знака.')).toBeVisible()
  await register(home, 'sveta-one')
  const before = Object.keys((await savedState(home)).done ?? {}).length
  expect(before).toBeGreaterThan(0)

  const phone = await device(browser)
  await login(phone, 'sveta-one', 'не тот пароль')
  await expect(phone.getByText('Логин или пароль не подходят.')).toBeVisible()
  await login(phone, 'sveta-one')
  await expect(phone.getByRole('heading', { name: 'Света' })).toBeVisible()
  await expect.poll(async () => Object.keys((await savedState(phone)).done ?? {}).length).toBe(before)
})

test('А-2 А-8 имя меняется на месте, пароль, выход и удаление', async ({ browser }) => {
  const home = await device(browser)
  await register(home, 'sveta-two')
  await press(home, 'Изменить имя и портрет')
  await home.getByLabel('Имя', { exact: true }).fill('Светлана')
  await press(home, 'Готово')
  await expect(home.getByRole('heading', { name: 'Светлана' })).toBeVisible()

  const phone = await device(browser)
  await login(phone, 'sveta-two')
  await expect(phone.getByRole('heading', { name: 'Светлана' })).toBeVisible()

  const next = 'другой пруд 92'
  await press(home, 'Сменить пароль')
  await home.getByLabel('Старый пароль').fill(PASSWORD)
  await home.getByLabel('Новый пароль').fill(next)
  await press(home, 'Сменить')
  await expect(home.getByText(/^Пароль изменён\./)).toBeVisible()
  await phone.reload()
  await expect(phone.getByRole('heading', { name: 'Вход в аккаунт' })).toBeVisible()

  await press(home, 'Удалить аккаунт')
  await home.getByLabel('Пароль', { exact: true }).fill(next)
  await press(home, 'Удалить')
  // Форма помнит, что в последний раз здесь регистрировались.
  await expect(home.getByRole('heading', { name: 'Новый аккаунт' })).toBeVisible()
  await login(phone, 'sveta-two', next)
  await expect(phone.getByText('Логин или пароль не подходят.')).toBeVisible()
})
