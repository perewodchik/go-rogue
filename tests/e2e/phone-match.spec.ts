// Партия с персонажем на телефоне: лист сверху, доска под пальцами, под ней кнопки.
import type { Locator } from '@playwright/test'
import { target } from '../support/app.ts'
import { expect, test } from '../support/fixtures.ts'
import { OPEN, RESUME, stateWith } from '../support/matches.ts'
import { boxOf, settle } from '../support/phone.ts'
import { Table } from '../support/table.ts'

test.skip(target === 'old', 'в прототипе лист под доской')

const PHONES = [
  { width: 402, height: 690, board: 320 },
  { width: 390, height: 844, board: 340 },
  { width: 375, height: 560, board: 220 },
  { width: 320, height: 568, board: 220 },
]
for (const { board: least, ...size } of PHONES)
  test(`доска внизу и крупнее, ${size.width}×${size.height}`, async ({ open, page }) => {
    await open({ state: stateWith(OPEN['mika-first']), hurry: 8 })
    await page.getByRole('button', { name: RESUME }).first().dispatchEvent('click')
    const table = new Table(page)
    const pass = table.button('Пас')
    await expect(pass).toBeEnabled({ timeout: 8000 })
    await page.setViewportSize(size)
    const board = page.locator('[data-scene] canvas').last().locator('..')
    const check = async (key: Locator) => {
      await settle(table.sheet, board)
      const [sheet, wood, button] = [await boxOf(table.sheet), await boxOf(board), await boxOf(key)]
      expect(sheet.y, 'лист не выше экрана').toBeGreaterThanOrEqual(52)
      expect(sheet.y + sheet.height, 'лист над доской').toBeLessThanOrEqual(wood.y)
      expect(wood.y + wood.height, 'доска над кнопками').toBeLessThanOrEqual(button.y)
      expect(button.y + button.height).toBeLessThanOrEqual(size.height)
      expect(button.x + button.width, 'ряд во всю ширину').toBeGreaterThan(size.width - 12)
      return { sheet, wood }
    }
    await expect.poll(async () => (await boxOf(board)).width).toBeGreaterThan(least)
    const { wood } = await check(pass)
    expect(await table.sheet.evaluate((el) => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(0)

    // Нажатие пальцем попадает в пункт, и доска от реплик не двигается.
    await page.mouse.click(wood.x + wood.width / 2, wood.y + wood.width / 2)
    await expect(pass).toBeEnabled()
    expect(await boxOf(board)).toEqual(wood)

    await page.getByRole('button', { name: 'Вид', exact: true }).click()
    await expect(page.getByRole('radiogroup').first()).toBeVisible()
    await page.getByRole('button', { name: 'Готово' }).click()
    await expect(pass).toBeVisible()
    await expect.poll(() => boxOf(board)).toEqual(wood)

    await table.button('Сдаться').click()
    await table.button('Сдаться').click()
    const again = table.sheet.locator('[data-main]')
    await expect(again).toBeVisible()
    await expect(pass).toHaveCount(0)
    const { sheet: talk } = await check(again)
    if (size.height > 800) expect(talk.y, 'лист стоит сразу под верхними кнопками').toBeLessThanOrEqual(62)
    const pair = await table.sheet.getByRole('button', { name: /Дальше|Ещё партию/ }).all()
    const looks = pair.map((key) =>
      key.evaluate((el) => {
        const { top, height } = el.getBoundingClientRect()
        return [top, height, /0px (\d+)px 0px/.exec(getComputedStyle(el).boxShadow)?.[1]].join()
      }),
    )
    const [one, other] = await Promise.all(looks)
    expect(one, 'кнопки одной высоты вместе с толщиной').toBe(other)
  })

test('подсчёт на телефоне: счёт над доской, кнопка под ней', async ({ open, page }) => {
  test.setTimeout(90_000)
  await open({ state: stateWith(OPEN.nao1), hurry: 8 })
  await page.getByRole('button', { name: RESUME }).first().dispatchEvent('click')
  const table = new Table(page)
  const pass = table.button('Пас')
  await expect(pass).toBeEnabled({ timeout: 8000 })
  await page.setViewportSize({ width: 402, height: 690 })
  const go = table.sheet.locator('[data-main]')
  // Нао может ещё поиграть, прежде чем спасует в ответ.
  await expect(async () => {
    if (await pass.isEnabled({ timeout: 200 }).catch(() => false)) await pass.click({ timeout: 500 })
    await expect(go).toBeVisible({ timeout: 700 })
  }).toPass({ timeout: 60_000 })
  const wood = page.locator('[data-scene] canvas').last().locator('..')
  await settle(table.sheet, wood)
  const board = await boxOf(wood)
  const sheet = await boxOf(table.sheet)
  expect(sheet.y).toBeGreaterThanOrEqual(52)
  expect(sheet.y + sheet.height).toBeLessThanOrEqual(board.y)
  expect(board.y + board.height).toBeLessThanOrEqual((await boxOf(go)).y)
})

test('от касания не выделяется ни текст за столом, ни рисунок', async ({ open, page }) => {
  await open({ state: stateWith(OPEN['mika-first']), hurry: 8 })
  const held = { 'pointer-events': 'none', 'user-select': 'none' }
  for (const [name, value] of Object.entries(held))
    await expect(page.locator('img').first()).toHaveCSS(name, value)
  await page.getByRole('button', { name: RESUME }).first().dispatchEvent('click')
  const { sheet } = new Table(page)
  await expect(sheet).toBeVisible()
  const taken = await sheet.evaluate((node) => {
    getSelection()!.selectAllChildren(node)
    return getSelection()!.toString().trim()
  })
  expect(taken).toBe('')
})
