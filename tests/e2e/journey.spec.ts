// Путь человека: гость ходит по приложению, хозяин сайта видит это по порядку. Набранного в пути нет.
import { createHash } from 'node:crypto'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { type Browser, expect, type Page, test } from '@playwright/test'
import { closeOgs, keepFonts, prepare } from '../support/browser.ts'
import { type OwnServer, portFor, startServer } from '../support/server.ts'
import { progressAt, ROUTE } from '../support/states.ts'
import { Table } from '../support/table.ts'

const KEY = 'proverochnyy-klyuch-dlya-stsenariya'
// Браузер без окна «Люди» принимают за проверку, поэтому он называет себя обычным.
const PERSON = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/149.0.0.0 Safari/537.36'
test.use({ launchOptions: { args: [`--user-agent=${PERSON}`] } })
const PASSWORD = 'тихий пруд 81'
let server: OwnServer
test.beforeAll(async ({}, info) => {
  const env = { TROPA_ADMIN: createHash('sha256').update(KEY).digest('hex') }
  server = await startServer(portFor(info), { env })
})
test.afterAll(() => server.stop())

async function visit(
  browser: Browser,
  address: string,
  state: object | null = null,
  isPerson = true,
): Promise<Page> {
  const context = await browser.newContext({ reducedMotion: 'reduce', locale: 'ru-RU' })
  await keepFonts(context)
  await closeOgs(context)
  const page = await context.newPage()
  await prepare(page, { lang: 'ru', state })
  // Под программой запись выключена, а здесь проверяем её саму.
  if (isPerson) await page.addInitScript(() => localStorage.setItem('tropa.quiet', '0'))
  await page.goto(server.url + address)
  return page
}

/** Сколько всего заходов записал сервер. */
function visitCount(): number {
  const db = new DatabaseSync(join(server.data, 'journey.db'), { readOnly: true })
  const row = db.prepare('SELECT count(*) AS count FROM tropa_visits').get()
  db.close()
  return Number(row!['count'])
}

// Первая в файле: заходы из других проверок доходят до сервера с опозданием и сбили бы счёт.
test('проверка сайта из-под программы и страница с ?quiet в «Людей» не попадают', async ({ browser }) => {
  const before = visitCount()
  const walk = async (page: Page) => {
    await page.getByRole('navigation', { name: 'Разделы' }).getByRole('button', { name: 'Знания' }).click()
    // Ушёл со страницы: всё записанное уходит вслед.
    await page.goto('about:blank')
  }
  await walk(await visit(browser, 'trail', null, false))
  // Человек с ?quiet: молчит только из-за адреса.
  await walk(await visit(browser, 'trail?quiet'))
  await walk(await visit(browser, 'trail'))
  await expect.poll(visitCount).toBe(before + 1)
  // Опоздавшие отправки успели бы дойти.
  await new Promise((done) => setTimeout(done, 1000))
  expect(visitCount()).toBe(before + 1)
})

test('гость учится и листает книгу, хозяин по ключу видит весь его путь', async ({ browser }) => {
  test.slow()
  const guest = await visit(browser, 'trail', progressAt(ROUTE.indexOf('0.05'), 1))
  await guest
    .getByRole('button', { name: /Следующий шаг/ })
    .first()
    .click()
  await guest.getByRole('dialog').first().getByRole('button').first().click()
  await guest.getByRole('button', { name: 'Дальше' }).click()
  await guest.getByRole('button', { name: 'На тропу' }).first().click()
  await guest.getByRole('navigation', { name: 'Разделы' }).getByRole('button', { name: 'Знания' }).click()
  await guest.keyboard.press('F2')
  await guest.getByRole('textbox').first().fill('тайные слова')
  const name = `Гость ${(await guest.evaluate(() => localStorage.getItem('tropa.device')!)).slice(0, 5)}`
  // Ушёл со страницы: остаток уходит вслед.
  await guest.goto('about:blank')

  const owner = await visit(browser, `trail?admin=${KEY}`)
  await expect(owner.getByRole('heading', { name: 'Новый аккаунт' })).toBeVisible()
  expect(owner.url(), 'ключ в адресе не остаётся').not.toContain(KEY)
  await owner.getByLabel('Логин').fill('hozyain')
  await owner.getByLabel('Пароль', { exact: true }).fill(PASSWORD)
  await owner.getByRole('button', { name: 'Создать аккаунт', exact: true }).click()
  await expect(owner.getByRole('tab', { name: 'Люди' })).toHaveAttribute('aria-selected', 'true')

  await owner.getByRole('button', { name }).first().click()
  const main = owner.getByRole('main')
  await expect(main.locator('summary', { hasText: 'Урок «' }).first()).toBeVisible()
  await expect(main.locator('summary', { hasText: 'Знания' }).first()).toContainText('нажатие «Знания»')
  await expect(main).toContainText('дошёл до шага 2 из')
  await expect(main).not.toContainText('тайные')
  await owner.screenshot({ path: '.work/journey.png' })

  // Телефон: в «Разработку» ведёт аккаунт, список людей и путь человека по очереди.
  await owner.setViewportSize({ width: 402, height: 690 })
  await expect(main.getByRole('heading', { name: 'Люди' })).toBeHidden()
  await owner.screenshot({ path: '.work/journey-phone.png' })
  await owner.goto(`${server.url}#me`)
  await owner.screenshot({ path: '.work/me-phone.png' })
  await main.getByRole('button', { name: 'Люди', exact: true }).click()
  // Инструменты в одну строку, отбор убирает лишних.
  const tops = await main
    .getByRole('tab')
    .evaluateAll((tabs) => tabs.map((tab) => tab.getBoundingClientRect().top))
  expect(new Set(tops).size).toBe(1)
  await main.getByLabel('Кто').selectOption('С аккаунтом')
  await expect(owner.getByRole('button', { name })).toHaveCount(0)
  await expect(main.getByRole('button', { name: /^hozyain/ })).toBeVisible()
  await main.getByLabel('Кто').selectOption('Гости')
  await expect(main.getByRole('button', { name: /^hozyain/ })).toHaveCount(0)
  await owner.screenshot({ path: '.work/journey-list.png' })
  // Похожее на проверку людьми не считается и лежит отдельно.
  const headless = { browser: 'HeadlessChrome/149.0.0.0', device: 'computer' }
  const steps = [{ at: 1, name: 'press', page: 'trail' }]
  const data = { visit: 'proverka1', device: 'proverka1', info: headless, steps }
  const sent = owner.evaluate(async (body) => {
    const headers = { 'Content-Type': 'application/json' }
    return (await fetch('/api/journey', { method: 'POST', credentials: 'omit', headers, body })).status
  }, JSON.stringify(data))
  expect(await sent).toBe(200)
  await main.getByRole('button', { name: 'Обновить' }).click()
  await expect(main.getByText('Похоже на проверки, отдельно: 1')).toBeVisible()
  await expect(main.getByRole('button', { name: /^Гость prove/ })).toHaveCount(0)
  await owner.screenshot({ path: '.work/journey-people.png' })
  await main.getByLabel('Кто').selectOption('Похоже на проверки')
  await expect(main.getByRole('button', { name: /^Гость prove/ })).toBeVisible()
  await expect(owner.getByRole('button', { name })).toHaveCount(0)
  await main.getByLabel('Кто').selectOption('Гости')
  await owner.getByRole('button', { name }).first().click()

  // Заход стирают с вопросом, а человека целиком прямо из списка, не открывая. Отбор за это время не сбился.
  await main.getByRole('button', { name: 'Удалить заход' }).first().click()
  await main.getByRole('button', { name: 'Оставить' }).click()
  await main.getByRole('button', { name: 'Все люди' }).click()
  await expect(main.getByLabel('Кто')).toHaveValue('guests')
  await main.getByRole('button', { name: `Удалить: ${name}` }).click()
  await owner.screenshot({ path: '.work/journey-ask.png' })
  await main.getByRole('button', { name: 'Удалить', exact: true }).click()
  await expect(owner.getByRole('button', { name })).toHaveCount(0)

  // Замечание гостя со всеми подробностями и ключ для скрипта.
  const writer = await visit(browser, 'drills')
  // F2 до первой отрисовки пропадает.
  await expect(writer.getByRole('button', { name: 'Замечание' })).toBeVisible()
  await writer.keyboard.press('F2')
  await writer.getByRole('button', { name: 'Снять страницу' }).click()
  await expect(writer.getByText('Обведите место')).toBeVisible()
  await writer.getByRole('textbox').first().fill('Кнопка уехала')
  await writer.getByRole('button', { name: 'Отправить' }).click()
  await expect(writer.getByText(/Записано|№/).first()).toBeVisible()
  await main.getByRole('tab', { name: 'Замечания' }).click()
  const remark = main.getByRole('listitem', { name: 'Замечание 1' })
  await expect(remark).toContainText('Кнопка уехала')
  await remark.getByRole('button', { name: 'Снимок' }).click()
  await expect(remark.getByRole('img')).toBeVisible()
  await owner.screenshot({ path: '.work/remarks-phone.png' })
  // Слова замечания можно исправить на месте.
  await remark.getByRole('button', { name: 'Исправить текст' }).click()
  await remark.getByRole('textbox', { name: 'Текст замечания 1' }).fill('Кнопка уехала вниз')
  await remark.getByRole('button', { name: 'Сохранить' }).click()
  await expect(remark.getByText('Кнопка уехала вниз')).toBeVisible()
  await expect(remark.getByRole('textbox')).toHaveCount(0)
  await remark.getByRole('button', { name: 'Сделано' }).click()
  await expect(remark).toHaveCount(0)
  await main.getByRole('radio', { name: 'Сделанные 1' }).click()
  await expect(remark).toBeVisible()
  await main.getByRole('button', { name: 'Создать ключ' }).click()
  await expect(main.locator('code')).toHaveText(/^[\w-]{43}$/)

  const other = await visit(browser, 'dev/journey')
  await expect(other.getByText('Их видит только хозяин сайта')).toBeVisible()
})

const infoOf = (device: string): unknown => {
  const db = new DatabaseSync(join(server.data, 'journey.db'), { readOnly: true })
  const row = db.prepare('SELECT info FROM tropa_visits WHERE device = ?').get(device)
  db.close()
  return JSON.parse(String(row!['info']))
}
/** Что записал сервер, по порядку. */
function written(device: string): { name: string; data: Record<string, unknown> }[] {
  const db = new DatabaseSync(join(server.data, 'journey.db'), { readOnly: true })
  const rows = db
    .prepare(
      `SELECT s.name, s.data FROM tropa_steps s JOIN tropa_visits v ON v.id = s.visit
        WHERE v.device = ? ORDER BY s.at`,
    )
    .all(device) as { name: string; data: string }[]
  db.close()
  return rows.map(({ name, data }) => ({ name, data: JSON.parse(data) as Record<string, unknown> }))
}

test('партия: против кого, каждый камень и чем кончилось', async ({ browser }) => {
  const page = await visit(browser, 'trail', progressAt(ROUTE.indexOf('mika-first'), 1))
  await page
    .getByRole('button', { name: /Следующий шаг/ })
    .first()
    .click()
  await page.getByRole('dialog').getByRole('button', { name: 'Сесть за доску' }).click()
  const table = new Table(page)
  await expect(table.button(/Чай/)).toBeVisible()
  await table.tap('ee')
  await expect(table.button('Пас')).toBeEnabled({ timeout: 10_000 })
  await table.button(/Чай/).click()
  await expect(table.sheet.getByText(/Попробуйте сюда/)).toBeVisible({ timeout: 10_000 })
  await table.resign()
  await expect(table.sheet.getByRole('heading', { name: 'Не в этот раз' })).toBeVisible()
  const device = await page.evaluate(() => localStorage.getItem('tropa.device')!)
  await page.goto('about:blank')

  await expect.poll(() => written(device).map(({ name }) => name)).toContain('game')
  const steps = written(device)
  expect(infoOf(device)).toMatchObject({ device: 'computer', screen: expect.stringMatching(/^\d+×\d+$/) })
  const of = (name: string) => steps.filter((step) => step.name === name).map(({ data }) => data)
  expect(of('match')).toEqual([expect.objectContaining({ foe: 'mika', size: 9, me: 'B', moves: 0 })])
  expect(of('stone')).toEqual([{ point: 'ee', color: 'B' }])
  expect(of('game')).toEqual([expect.objectContaining({ kind: 'bot', foe: 'mika', won: false, me: 'B' })])
  expect(of('game')[0]!['moves']).toMatch(/^Bee W/)
  expect(of('reply')).toEqual([expect.objectContaining({ color: 'W' })])
  expect(of('help')).toEqual([expect.objectContaining({ kind: 'tea' })])
  expect(of('resign')).toEqual([{ count: 2 }])
  expect(of('leave')).toEqual([])
  expect(of('profile')[0]).toMatchObject({ games: 0, won: 0, kyu: expect.any(Number) })
  expect(of('press').map(({ label }) => label)).toContain('Сесть за доску')
})
