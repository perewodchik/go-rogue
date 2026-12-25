// Аккаунт: свой сервер с пустой базой, два устройства одного человека.
import { readFileSync } from 'node:fs'
import { expect, test, type Browser, type Page } from '@playwright/test'
import { target } from '../support/app.ts'
import { closeOgs, keepFonts, prepare } from '../support/browser.ts'
import { portFor, startServer, type OwnServer } from '../support/server.ts'
import { STATES } from '../support/states.ts'

let server: OwnServer
test.beforeAll(async ({}, info) => {
  server = await startServer(portFor(info))
})
test.afterAll(() => server.stop())

const PASSWORD = 'тихий пруд 81'
const someProgress = STATES.at(-1)!.state

async function device(browser: Browser, state: object | null = null, hash = 'me/login'): Promise<Page> {
  const context = await browser.newContext({ reducedMotion: 'reduce', locale: 'ru-RU' })
  await keepFonts(context)
  await closeOgs(context)
  const page = await context.newPage()
  await prepare(page, { lang: 'ru', state })
  await page.goto(`${server.url}#${hash}`)
  return page
}
/** Имя, язык, данные и выход лежат на своей вкладке. */
const toSettings = (page: Page) => page.getByRole('tab', { name: 'Настройки' }).click()
const press = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click()

async function register(page: Page, login: string): Promise<void> {
  await page.getByRole('radio', { name: 'Регистрация' }).click()
  await page.getByLabel('Логин').fill(login)
  await page.getByLabel('Пароль', { exact: true }).fill(PASSWORD)
  await press(page, 'Создать аккаунт')
  await expect(page.getByText(login).first()).toBeVisible()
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
  await expect(phone.getByRole('heading', { name: 'sveta-one' })).toBeVisible()
  await expect.poll(async () => Object.keys((await savedState(phone)).done ?? {}).length).toBe(before)
})

test('А-2 А-8 имя меняется на месте, пароль, выход и удаление', async ({ browser }) => {
  const home = await device(browser)
  await register(home, 'sveta-two')
  await toSettings(home)
  await home.getByLabel('Имя', { exact: true }).fill('Светлана')
  await home.keyboard.press('Enter')
  await expect(home.getByRole('button', { name: 'Аккаунт', exact: true })).toContainText('Светлана')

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
  await expect(phone.getByText('Гость на тропе')).toBeVisible()

  await press(home, 'Удалить аккаунт')
  await home.getByLabel('Пароль', { exact: true }).fill(next)
  await press(home, 'Удалить')
  await expect(home.getByText('Гость на тропе')).toBeVisible()
  await open(phone, 'me/login')
  await login(phone, 'sveta-two', next)
  await expect(phone.getByText('Логин или пароль не подходят.')).toBeVisible()
})

const readPages = (page: Page) =>
  page.evaluate(() => {
    const state = JSON.parse(localStorage.getItem('tropa.v1') ?? '{}') as { read?: object }
    return Object.keys(state.read ?? {}).sort()
  })
const sent = (page: Page) =>
  page.waitForResponse((answer) => answer.url().endsWith('/api/state') && answer.status() === 200)
const open = (page: Page, hash: string) => page.evaluate((next) => void (location.hash = next), hash)

/** Глава прочитана, когда её долистали. */
async function readThrough(page: Page, id: string) {
  await open(page, `book/manual/${id}`)
  const onward = page.getByRole('main').getByRole('button', { name: 'Дальше' })
  const last = page.getByRole('main').getByRole('link', { name: /^Следующая страница/ })
  await expect(onward.or(last)).toBeVisible()
  while (await onward.isVisible()) await onward.click()
}

test('А-7 два устройства читали разное: ничего не потерялось', async ({ browser }) => {
  const home = await device(browser)
  await register(home, 'sveta-three')
  const phone = await device(browser)
  await login(phone, 'sveta-three')
  await expect(phone.getByRole('heading', { name: 'sveta-three' })).toBeVisible()

  const first = sent(phone)
  await readThrough(phone, 'r-before')
  await first
  // Дом о чтении на телефоне не знает: сервер ответит отказом и пришлёт ту версию.
  await readThrough(home, 'r-pass')
  await expect.poll(() => readPages(home)).toEqual(['manual/r-before', 'manual/r-pass'])
  await expect
    .poll(async () => {
      await phone.reload()
      return readPages(phone)
    })
    .toEqual(['manual/r-before', 'manual/r-pass'])
})

test('А-7 А-8 вышли везде: неотправленное ждёт следующего входа', async ({ browser }) => {
  const home = await device(browser)
  await register(home, 'sveta-four')
  const phone = await device(browser)
  await login(phone, 'sveta-four')
  await expect(phone.getByRole('heading', { name: 'sveta-four' })).toBeVisible()

  await phone.context().route('**/api/state', (route) => route.abort())
  await readThrough(phone, 'r-before')
  await expect.poll(() => readPages(phone)).toEqual(['manual/r-before'])
  await open(home, 'me/settings')
  await press(home, 'Выйти на всех устройствах')
  await expect(home.getByText('Выйти везде?')).toBeVisible()
  await press(home, 'Выйти везде')
  await expect(home.getByText('Гость на тропе')).toBeVisible()

  await phone.context().unroute('**/api/state')
  await open(phone, 'me')
  await phone.reload()
  await expect(phone.getByText('Гость на тропе')).toBeVisible()
  expect(await readPages(phone)).toEqual([])
  const again = sent(phone)
  await open(phone, 'me/login')
  await login(phone, 'sveta-four')
  await expect(phone.getByRole('heading', { name: 'sveta-four' })).toBeVisible()
  await again
  expect(await readPages(phone)).toEqual(['manual/r-before'])
})

test('А-6 прогресс гостя переносят после входа', async ({ browser }) => {
  const home = await device(browser)
  await register(home, 'sveta-five')
  const phone = await device(browser, someProgress)
  const guest = Object.keys((await savedState(phone)).done ?? {})
  await login(phone, 'sveta-five')
  await expect(phone.getByRole('heading', { name: 'Перенести прогресс гостя?' })).toBeVisible()
  await expect(phone.getByText(/^До входа вы занимались здесь без аккаунта: \d+ урок/)).toBeVisible()
  expect(Object.keys((await savedState(phone)).done ?? {})).toEqual([])
  const moved = sent(phone)
  await press(phone, 'Перенести')
  await expect(phone.getByRole('heading', { name: 'Перенести прогресс гостя?' })).toBeHidden()
  expect(Object.keys((await savedState(phone)).done ?? {}).sort()).toEqual([...guest].sort())
  await moved
})

test('А-6 гость отказался переносить и после выхода возвращается', async ({ browser }) => {
  const home = await device(browser)
  await register(home, 'sveta-six')
  const phone = await device(browser, someProgress)
  const guest = Object.keys((await savedState(phone)).done ?? {}).length
  await login(phone, 'sveta-six')
  await press(phone, 'Не нужно')
  await expect(phone.getByRole('heading', { name: 'Перенести прогресс гостя?' })).toBeHidden()
  if (target === 'new') {
    // Находка 39: прототип забывал ответ после первого же сохранения.
    const saved = sent(phone)
    await toSettings(phone)
    await phone.getByText('Координаты на доске').click()
    await saved
    await phone.reload()
    await expect(phone.getByRole('button', { name: 'Выйти', exact: true })).toBeVisible()
    await open(phone, 'me')
    await expect(phone.getByRole('heading', { name: 'sveta-six' })).toBeVisible()
    await expect(phone.getByRole('heading', { name: 'Перенести прогресс гостя?' })).toBeHidden()
  }
  await toSettings(phone)
  await press(phone, 'Выйти')
  await expect(phone.getByText('Гость на тропе')).toBeVisible()
  expect(Object.keys((await savedState(phone)).done ?? {})).toHaveLength(guest)
})

test('А-5 набранное переживает смену языка, пароль нет', async ({ browser }) => {
  const page = await device(browser)
  await page.getByLabel('Логин').fill('sveta')
  await page.getByLabel('Пароль', { exact: true }).fill('что-то')
  await page.getByRole('radio', { name: 'EN' }).first().click()
  await expect(page.getByLabel('Username')).toHaveValue('sveta')
  await expect(page.getByLabel('Password', { exact: true })).toHaveValue('')
  await page.getByRole('button', { name: 'Show', exact: true }).click()
  await expect(page.getByLabel('Password', { exact: true })).toHaveAttribute('type', 'text')
})

test('А-9 свои данные скачиваются файлом', async ({ browser }) => {
  const home = await device(browser, someProgress, 'me/settings')
  const download = async () => {
    const [file] = await Promise.all([home.waitForEvent('download'), press(home, 'Скачать мои данные')])
    expect(file.suggestedFilename()).toBe('tropa-go.json')
    return JSON.parse(readFileSync(await file.path(), 'utf8')) as Record<string, unknown>
  }
  expect(Object.keys(await download())).toEqual(['hero', 'state'])
  await open(home, 'me/login')
  await register(home, 'sveta-seven')
  await toSettings(home)
  const own = await download()
  expect(Object.keys(own).sort()).toEqual(['account', 'games', 'notes', 'progress'])
  expect(own['account']).toMatchObject({ login: 'sveta-seven', name: 'sveta-seven' })
})

test('А-10 начать с нуля стирает прогресс и на другом устройстве', async ({ browser }) => {
  const home = await device(browser, someProgress)
  await register(home, 'sveta-eight')
  const phone = await device(browser)
  await login(phone, 'sveta-eight')
  await expect.poll(async () => Object.keys((await savedState(phone)).done ?? {}).length).toBeGreaterThan(0)

  await toSettings(home)
  await press(home, 'Начать с нуля')
  await press(home, 'Отмена')
  await expect(home.getByText('Стереть прогресс?')).toBeHidden()
  await press(home, 'Начать с нуля')
  const wiped = sent(home)
  await press(home, 'Стереть')
  await wiped
  await expect(home).toHaveURL(/[#/]trail$/)
  expect(Object.keys((await savedState(home)).done ?? {})).toEqual([])
  await phone.reload()
  await expect.poll(async () => Object.keys((await savedState(phone)).done ?? {})).toEqual([])
})

test('А-10 кнопок для проверки в готовом приложении нет', async ({ browser }) => {
  test.skip(target === 'old', 'находка 20: в прототипе они видны всем')
  const page = await device(browser, null, 'me/settings')
  await expect(page.getByRole('button', { name: 'Начать с нуля' })).toBeVisible()
  await expect(page.getByRole('button', { name: /Вернуть пример|Открыть два района/ })).toHaveCount(0)
})
