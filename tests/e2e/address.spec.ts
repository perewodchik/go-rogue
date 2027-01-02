// Адреса без «#»: их отдаёт свой сервер. Прежние ссылки и закладки ведут туда же.
import { expect, test, type Page } from '@playwright/test'
import { closeOgs, keepFonts, prepare } from '../support/browser.ts'
import { type OwnServer, portFor, startServer } from '../support/server.ts'

let server: OwnServer
test.beforeAll(async ({}, info) => {
  server = await startServer(portFor(info))
})
test.afterAll(() => server.stop())

const failed: string[] = []
test.beforeEach(async ({ page, context }) => {
  failed.length = 0
  page.on('response', (answer) => answer.status() >= 400 && failed.push(`${answer.status()} ${answer.url()}`))
  page.on('pageerror', (error) => failed.push(error.message))
  await keepFonts(context)
  await closeOgs(context)
  await prepare(page, { lang: 'ru' })
})
const pathOf = (page: Page) => page.url().slice(server.url.length - 1)
const at = (page: Page, path: string) => expect.poll(() => pathOf(page)).toBe(path)

test('Замечание 7: разделы без «#», обновление страницы и «Назад» возвращают туда же', async ({ page }) => {
  await page.goto(server.url)
  await at(page, '/trail')
  await page
    .getByRole('link', { name: 'Знания' })
    .or(page.getByRole('button', { name: 'Знания' }))
    .first()
    .click()
  await at(page, '/book')
  await page.goto(`${server.url}book/manual/net`)
  const title = page.getByRole('main').getByRole('heading').first()
  await expect(title).toBeVisible()
  const said = await title.innerText()
  await page.reload()
  await expect(title).toHaveText(said)
  await at(page, '/book/manual/net')
  await page.goBack()
  await at(page, '/book')
  expect(await page.locator('a[href*="#"]').count()).toBe(0)
  expect(failed).toEqual([])
})

test('Замечание 99: адрес урока /trail/0.02 без «#» открывает урок и переживает обновление', async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem('tropa.v1', JSON.stringify({ v: 1, done: { 'st-arrive': 1, '0.01': 1 } }))
  })
  await page.goto(`${server.url}trail/0.02`)
  await expect(page.locator('[data-sheet] h2')).toContainText('Захват')
  await page.reload()
  await expect(page.locator('[data-sheet] h2')).toContainText('Захват')
  await at(page, '/trail/0.02')
  expect(failed).toEqual([])
})

test('Замечание 7: картинки и шрифты на глубоком адресе на месте', async ({ page }) => {
  await page.goto(`${server.url}trail/market`)
  await page.getByRole('main').waitFor()
  await page.waitForLoadState('networkidle')
  const broken = await page.evaluate(() =>
    [...document.images].filter((image) => image.complete && !image.naturalWidth).map(({ src }) => src),
  )
  expect(broken).toEqual([])
  expect(failed).toEqual([])
  // Значок и описание приложения браузер спрашивает позже, когда адрес уже другой.
  const links = await page
    .locator('link[rel=manifest], link[rel*=icon]')
    .evaluateAll((all) => all.map((link) => link.getAttribute('href')))
  expect(links.length).toBeGreaterThan(1)
  for (const link of links) expect(link).toMatch(new RegExp(`^${server.url}(app|icons/)`))
})

for (const [old, now] of [
  ['#trail/market', '/trail/market'],
  ['#book/notes', '/book/notes'],
  ['#studio', '/me/studio'],
  ['#me/settings', '/me/settings'],
  ['?lang=en#play', '/play?lang=en'],
])
  test(`Замечание 7: прежняя ссылка ${old} открывает ${now}`, async ({ page }) => {
    await page.goto(server.url + old)
    await page.getByRole('main').waitFor()
    await at(page, now!)
    // И когда её вставили в открытую вкладку.
    await page.evaluate(() => void (location.hash = 'drills'))
    await at(page, old!.startsWith('?') ? '/drills?lang=en' : '/drills')
    await page.goBack()
    await at(page, now!)
    expect(failed).toEqual([])
  })
