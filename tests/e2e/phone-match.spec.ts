// Партия с персонажем на телефоне: соперник сверху, кнопки под доской.
import { expect, test } from '../support/fixtures.ts'
import { finished, OPEN, RESUME, stateWith } from '../support/matches.ts'
import { expectStage } from '../support/phone.ts'
import { Table } from '../support/table.ts'

const PHONES = [
  { width: 402, height: 690, board: 320 },
  { width: 390, height: 844, board: 340 },
  { width: 375, height: 560, board: 220 },
  { width: 320, height: 568, board: 220 },
]
for (const { board: least, ...size } of PHONES)
  test(`доска между листами, ${size.width}×${size.height}`, async ({ open, page }) => {
    await open({ state: stateWith(OPEN['mika-first']), hurry: 8 })
    await page.getByRole('button', { name: RESUME }).first().dispatchEvent('click')
    const table = new Table(page)
    const pass = table.button('Пас')
    await expect(pass).toBeEnabled({ timeout: 8000 })
    await page.setViewportSize(size)
    const wood = await expectStage(table, least)
    // Нажатие пальцем ставит прицел, а доска от прицела и реплик не двигается.
    await page.mouse.click(wood.x + wood.width / 2, wood.y + wood.width * 0.86)
    await table.button(/^Поставить/).click()
    await expect(pass).toBeEnabled({ timeout: 8000 })
    expect(await expectStage(table, least)).toEqual(wood)

    await page.getByRole('button', { name: 'Настройки' }).click()
    await page.getByRole('tab', { name: 'Вид' }).click()
    await expect(page.getByRole('radiogroup').first()).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(pass).toBeVisible()

    await table.resign()
    await expect(table.sheet.locator('[data-main]')).toBeVisible()
    await expectStage(table, least * 0.6)
    await table.expectTwins('Ещё партию', 'Дальше')
  })

test('подсчёт на телефоне: счёт над доской, кнопка под ней', async ({ open, page }) => {
  await open({ state: stateWith(finished(true)), hurry: 8 })
  await page.getByRole('button', { name: RESUME }).first().dispatchEvent('click')
  const table = new Table(page)
  await expect(table.button('Пас')).toBeEnabled({ timeout: 8000 })
  await page.setViewportSize({ width: 402, height: 690 })
  await table.pass()
  await expect(table.button('Всё верно')).toBeVisible({ timeout: 15_000 })
  await expectStage(table, 240)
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
