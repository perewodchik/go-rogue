// Обзор аккаунта и страница входа: порядок на странице и возврат туда, откуда пришли.
import { expect, test, type Browser, type Page } from '@playwright/test'
import { closeOgs, keepFonts, prepare } from '../support/browser.ts'
import { portFor, startServer, type OwnServer } from '../support/server.ts'
import { STATES } from '../support/states.ts'

let server: OwnServer
test.beforeAll(async ({}, info) => {
  server = await startServer(portFor(info))
})
test.afterAll(() => server.stop())

const PASSWORD = 'тихий пруд 81'
/** Гость с прогрессом на обзоре. */
async function guest(browser: Browser): Promise<Page> {
  const context = await browser.newContext({ reducedMotion: 'reduce', locale: 'ru-RU' })
  await keepFonts(context)
  await closeOgs(context)
  const page = await context.newPage()
  await prepare(page, { lang: 'ru', state: STATES.at(-1)!.state })
  await page.goto(`${server.url}#me`)
  return page
}
const press = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click()
const open = (page: Page, hash: string) => page.evaluate((next) => void (location.hash = next), hash)

test('А-5 гостю первым делом видно, что он не вошёл, после входа он там же, откуда пришёл', async ({
  browser,
}) => {
  const page = await guest(browser)
  await expect(page.getByLabel('Логин')).toHaveCount(0)
  await expect(page.getByText('Вы не вошли в аккаунт')).toBeInViewport()
  await expect(page.getByRole('button', { name: 'Аккаунт', exact: true })).toContainText('вход не выполнен')
  await press(page, 'Создать аккаунт')
  await expect(page.getByRole('heading', { name: 'Новый аккаунт' })).toBeVisible()
  await expect(page.getByLabel('Логин')).toBeFocused()
  await expect(page.getByLabel('Логин')).toHaveAttribute('autocomplete', 'username')
  await expect(page.getByLabel('Пароль', { exact: true })).toHaveAttribute('autocomplete', 'new-password')
  await press(page, 'Назад')
  await expect(page.getByText('Гость на тропе')).toBeVisible()

  await open(page, 'drills')
  await open(page, 'me/login')
  await expect(page.getByLabel('Пароль', { exact: true })).toHaveAttribute('autocomplete', 'current-password')
  await page.getByRole('radio', { name: 'Регистрация' }).click()
  await page.getByLabel('Логин').fill('sveta-nine')
  await page.getByLabel('Пароль', { exact: true }).fill(PASSWORD)
  await press(page, 'Создать аккаунт')
  await expect(page).toHaveURL(/[#/]drills$/)
  // Вошедшему по старой ссылке форму не показываем.
  await open(page, 'me')
  await expect(page.getByRole('heading', { name: 'sveta-nine' })).toBeVisible()
  await expect(page.getByText('Вы не вошли в аккаунт')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Аккаунт', exact: true })).not.toContainText(
    'вход не выполнен',
  )
  await open(page, 'me/login')
  await expect(page).toHaveURL(/[#/]me$/)
})

test('А-1 на обзоре один главный совет, подробности и настройки на своих вкладках', async ({ browser }) => {
  const page = await guest(browser)
  const main = page.getByRole('main')
  await expect(main.getByText('Сейчас полезнее всего')).toHaveCount(1)
  await expect(main.getByRole('listitem')).toHaveCount(0)
  await expect(main.getByRole('radio')).toHaveCount(0)
  await press(page, 'Все темы')
  await expect(page).toHaveURL(/[#/]me\/skills$/)
  await page.getByRole('tab', { name: 'Настройки' }).click()
  await expect(page).toHaveURL(/[#/]me\/settings$/)
  await press(page, 'Оставить замечание')
  await expect(page.getByRole('dialog', { name: 'Замечание', exact: true })).toBeVisible()
  await open(page, 'me')
  await expect(main.getByRole('button', { name: /Подписи/ })).toHaveCount(0)
})

test('портреты свёрнуты: виден текущий, выбор закрывает список', async ({ browser }) => {
  const page = await guest(browser)
  await open(page, 'me/settings')
  const current = page.getByRole('button', { name: 'Портрет', exact: true })
  await expect(current).toHaveAttribute('aria-expanded', 'false')
  await expect(page.getByRole('radio', { name: 'Портрет 3' })).toBeHidden()
  await current.click()
  await page.getByRole('radio', { name: 'Портрет 3' }).click()
  await expect(page.getByRole('radio', { name: 'Портрет 3' })).toBeHidden()
  await expect(current).toBeFocused()
  await current.click()
  await expect(page.getByRole('radio', { name: 'Портрет 3' })).toBeChecked()
})
