// Замечания с телефона, 402 на 690: вывеска, полка, вкладки и стол партии по ссылке.
import { expect, test, type Browser, type Page } from '@playwright/test'
import { invite, sit, visitor } from '../support/friend.ts'
import { portFor, startServer, type OwnServer } from '../support/server.ts'
import { Table } from '../support/table.ts'

const PHONES = [
  { width: 402, height: 690 },
  { width: 375, height: 560 },
  { width: 320, height: 568 },
]
let server: OwnServer
test.beforeAll(async ({}, info) => {
  server = await startServer(portFor(info))
})
test.afterAll(() => server.stop())

async function phone(browser: Browser, url: string, size = PHONES[0]!): Promise<Page> {
  const page = await visitor(browser, url)
  await page.setViewportSize(size)
  await page.reload()
  return page
}
const boxOf = async (part: ReturnType<Page['locator']>) => (await part.boundingBox())!

for (const size of PHONES) {
  const { width, height } = size
  test(`вывеска, полка и вкладки помещаются, ${width}×${height}`, async ({ browser }) => {
    const page = await phone(browser, `${server.url}#trail/tea`, size)
    const words = page.getByText('Правила и конец партии', { exact: true })
    // Дорога раскладывается не сразу.
    await expect(words).toBeVisible()
    const sign = await boxOf(words)
    // Перекладина шире ткани на 13 с каждой стороны.
    expect(sign.x + sign.width + 13).toBeLessThanOrEqual(width - 16)

    await page.goto(`${server.url}#book`)
    const main = page.getByRole('main')
    await expect(main.getByRole('link', { name: 'Учебник' })).toBeVisible()
    expect(await main.evaluate((el) => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(0)
    await main.getByRole('link', { name: 'Учебник' }).click()
    await expect(page).toHaveURL(/book\/manual/)

    await page.goto(`${server.url}#play`)
    const tabs = page.getByRole('tablist', { name: 'С кем играть' }).getByRole('tab')
    await expect(tabs).toHaveCount(4)
    const boxes = await Promise.all((await tabs.all()).map(boxOf))
    expect(new Set(boxes.map(({ y }) => Math.round(y))).size, 'вкладки в один ряд').toBe(1)
    const last = boxes.at(-1)!
    expect(last.x + last.width).toBeLessThanOrEqual(width)
  })

  test(`партия по ссылке: доска внизу, чат справа, ${width}×${height}`, async ({ browser }) => {
    const host = await phone(browser, `${server.url}#play/friend`, size)
    const guest = await visitor(browser, await invite(host, 'Аня'))
    await sit(guest, 'Боря')
    const [black, white] = [new Table(host), new Table(guest)]
    const pass = host.getByRole('button', { name: 'Пас' })
    await expect(host.getByText('Ваш ход.')).toBeVisible({ timeout: 9000 })
    const board = await boxOf(host.locator('[data-scene] canvas').last().locator('..'))
    const key = await boxOf(pass)
    expect(key.y + key.height, '«Пас» над доской').toBeLessThanOrEqual(board.y)
    expect(board.y + board.height, 'под доской место для кнопок').toBeLessThanOrEqual(height - 60)
    await expect(host.getByRole('button', { name: 'Замечание' })).toHaveCount(0)
    expect(board.width).toBeGreaterThan(240)

    await black.tap('cc')
    await expect(white.sheet.getByText('Ваш ход.')).toBeVisible()
    await white.sheet.getByLabel('Реплика').fill('Привет')
    await white.button('Отправить').click()
    await expect(host.getByRole('alert')).toContainText('Привет')
    await expect(host.getByLabel('Новых сообщений: 1')).toBeVisible()
    await host.getByRole('alert').click()
    const chat = host.getByRole('dialog', { name: 'Чат' })
    await expect(chat.getByText('Привет')).toBeVisible()
    await chat.getByLabel('Реплика').fill('И вам')
    await chat.getByRole('button', { name: 'Отправить' }).click()
    await expect(white.sheet.getByText('И вам')).toBeVisible()
    await expect(host.getByRole('alert')).toHaveCount(0)

    await chat.getByRole('button', { name: 'Вид' }).click()
    await expect(host.getByRole('radiogroup').first()).toBeVisible()
    await host.getByRole('button', { name: 'Готово' }).click()
    await expect(pass).toBeVisible()

    await white.tap('gg')
    await host.getByRole('button', { name: /^Чат/ }).click()
    await chat.getByRole('button', { name: 'Вернуть ход' }).click()
    await white.button('Не возвращать').click()
    await host.getByRole('button', { name: /^Чат/ }).click()
    await chat.getByRole('button', { name: 'Сдаться' }).click()
    await expect(chat).toHaveCount(0)
    await host.getByRole('button', { name: 'Сдаться' }).click()
    await expect(host.getByRole('heading', { name: 'Не в этот раз' })).toBeVisible()
    await expect(host.getByRole('button', { name: 'Ещё раз' })).toBeVisible()
  })
}
