// Панель разработчика: тропа, партия изнутри, прогресс. В прототипе её нет.
import type { Page } from '@playwright/test'
import { target } from '../support/app.ts'
import { openGame } from '../support/bot.ts'
import { expect, type Open, test } from '../support/fixtures.ts'
import { progressAt, ROUTE } from '../support/states.ts'

test.skip(target === 'old', 'в прототипе панели нет')

const savedOf = (page: Page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem('tropa.v1') ?? '{}') as { done: Record<string, 1> })

async function openPanel(open: Open, page: Page, step: string) {
  await open({ state: progressAt(ROUTE.indexOf(step), 1), hurry: 8 })
  const panel = page.getByRole('complementary', { name: 'Отладка' })
  await expect(async () => {
    await page.keyboard.press('F1')
    await expect(panel).toBeVisible({ timeout: 700 })
  }).toPass()
  const press = (name: string | RegExp) => panel.getByRole('button', { name }).first().click()
  return { panel, press }
}

test('ОТ-1 панели не видно, пока не нажали F1, и второе нажатие её прячет', async ({ open, page }) => {
  await open()
  await expect(page.getByRole('complementary', { name: 'Отладка' })).toHaveCount(0)
  await expect(page.getByText('Отладка')).toHaveCount(0)
  const { panel } = await openPanel(open, page, '0.02')
  await page.keyboard.press('F1')
  await expect(panel).toHaveCount(0)
})

test('ОТ-6 панель лежит поверх игры, её таскают за шапку, место запоминается', async ({ open, page }) => {
  const { panel } = await openPanel(open, page, '0.02')
  const place = async () => (await panel.boundingBox())!
  const game = await page.locator('#root').boundingBox()
  expect(game).toMatchObject({ x: 0, width: page.viewportSize()!.width })
  const drag = async (dx: number, dy: number) => {
    const { x, y } = await place()
    await page.mouse.move(x + 14, y + 22)
    await page.mouse.down()
    await page.mouse.move(x + 14 + dx, y + 22 + dy, { steps: 5 })
    await page.mouse.up()
  }
  const start = await place()
  await drag(300, 90)
  await expect.poll(place).toMatchObject({ x: start.x + 300, y: start.y + 90 })
  const moved = await place()
  await page.mouse.move(5, 5)
  expect(await place()).toEqual(moved)
  await page.keyboard.press('F1')
  await expect(panel).toHaveCount(0)
  await page.keyboard.press('F1')
  expect(await place()).toEqual(moved)
  // За край целиком не утащить: шапка остаётся видна.
  await page.setViewportSize({ width: 390, height: 400 })
  await expect
    .poll(async () => {
      const { x, y } = await place()
      return x <= 310 && y <= 352
    })
    .toBe(true)
})

test('ОТ-2 тропа: встать на любой шаг, засчитать, отложить и вернуть прогресс', async ({ open, page }) => {
  const { panel, press } = await openPanel(open, page, '0.02')
  await press('Прогресс')
  await press('Отложить сейчас')
  await press('Тропа')
  await press('Пройти всё')
  await expect(panel.getByText('Тропа пройдена')).toBeVisible()
  await press('Прогресс')
  await press('Вернуть')
  await press('Тропа')
  await expect(panel.getByText(/Сейчас: 0\.02/)).toBeVisible()
  await press('Засчитать и дальше')
  await expect(panel.getByText(/Сейчас: 0\.03/)).toBeVisible()
  expect(Object.keys((await savedOf(page)).done)).toContain('0.02')
})

test('ОТ-3 урок проходит себя сам до конца', async ({ open, page }) => {
  const { panel, press } = await openPanel(open, page, '0.02')
  await press('Открыть')
  await press('Стол')
  await panel.getByLabel('Пройти до конца самому').check()
  await expect.poll(async () => (await savedOf(page)).done['0.02'], { timeout: 25_000 }).toBe(1)
})

test('ОТ-4 партия: счёт, решения, отмотка, ход за соперника, победа', async ({ open, page }) => {
  test.slow()
  const id = ROUTE.find((step) => /^goro/.test(step))!
  const { panel, press } = await openPanel(open, page, id)
  await press('Открыть')
  await press('Стол')
  const moves = async () => (await openGame(page, id))?.log.length ?? 0
  await panel.getByRole('group', { name: 'Время на ход' }).getByRole('button', { name: '0,1 с' }).click()
  const me = panel.getByRole('group', { name: 'За вас ходит' })
  await me.getByRole('button', { name: 'движок', exact: true }).click()
  await expect.poll(moves, { timeout: 20_000 }).toBeGreaterThan(9)
  await panel
    .getByRole('group', { name: 'Соперник ходит' })
    .getByRole('button', { name: 'я', exact: true })
    .click()
  await me.getByRole('button', { name: 'я', exact: true }).click()
  await expect(panel.getByText(/^Впереди|^Поровну/)).toBeVisible()
  await expect(panel.getByRole('img', { name: 'График шанса' })).toBeVisible()
  await panel.getByLabel('Искать').check()
  await panel.getByLabel('Земля на доске').check()
  await expect(panel.getByText(/Нажмите на ход/)).toBeVisible()
  if (process.env['SHOT']) await page.screenshot({ path: '.work/shots/debug-match.png' })
  const before = await moves()
  await press('Ход назад')
  await expect.poll(moves).toBe(before - 1)
  await press('Ход вперёд')
  await expect.poll(moves).toBe(before)
  await press(/^Пас за/)
  await expect.poll(moves).toBe(before + 1)
  await press('Победить')
  await expect(page.getByRole('heading', { name: 'Победа' })).toBeVisible()
  await expect(panel.getByText('Партия окончена.')).toBeVisible()
})

test('ОТ-5 соперник ходит только с разрешения', async ({ open, page }) => {
  const id = ROUTE.find((step) => /^goro/.test(step))!
  const { panel, press } = await openPanel(open, page, id)
  await press('Открыть')
  await press('Стол')
  await panel.getByRole('button', { name: 'с разрешения' }).click()
  await press(/^Пас за себя/)
  await expect(panel.getByRole('button', { name: /^Разрешить/ })).toBeVisible()
  const moves = async () => (await openGame(page, id))?.log.length ?? 0
  expect(await moves()).toBe(1)
  await press(/^Разрешить/)
  await expect.poll(moves).toBe(2)
})
