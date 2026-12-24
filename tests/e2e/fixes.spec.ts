// Исправленные находки: здесь приложение нарочно ведёт себя не так, как прототип.
import type { Page } from '@playwright/test'
import { target } from '../support/app.ts'
import { expect, test } from '../support/fixtures.ts'
import { savedIn } from '../support/start.ts'
import { progressAt, ROUTE } from '../support/states.ts'
import { Table } from '../support/table.ts'

test.skip(target === 'old', 'в прототипе эти находки не исправлены')
const main = (page: Page) => page.getByRole('main')
const openGames = async (page: Page) =>
  Object.values(((await savedIn(page))['open'] ?? {}) as Record<string, { log: unknown[] }>)

test('Находки 1 и 2: свободные партии ждут каждая отдельно, лишнюю убирают', async ({ open }) => {
  const page = await open({ hash: 'play', state: progressAt(30, 1), hurry: 8 })
  for (const count of [1, 2]) {
    await page.clock.setFixedTime(Date.UTC(2026, 2, 12, 10, count))
    await main(page).getByRole('button', { name: 'Сесть за доску' }).click()
    const table = new Table(page)
    await expect(table.button('Пас')).toBeVisible()
    await table.tap('cc')
    await expect
      .poll(async () => (await openGames(page)).filter(({ log }) => log.length > 1).length)
      .toBe(count)
    await page.getByRole('button', { name: 'Выйти' }).click()
  }
  const waiting = main(page).getByRole('button', { name: /ждёт за доской/ })
  await expect(waiting).toHaveCount(2)
  await main(page).getByRole('button', { name: 'Убрать незаконченную партию' }).first().click()
  await expect(waiting).toHaveCount(1)
  expect(await openGames(page)).toHaveLength(1)
})

test('Находка 21: новый игрок начинает с первой сцены', async ({ open }) => {
  const page = await open()
  await expect(main(page).getByRole('button', { name: /Последняя станция\. Следующий шаг/ })).toBeVisible()
})

test('Находка 34: после Escape камень открывается с первого нажатия', async ({ open }) => {
  const page = await open({ state: progressAt(ROUTE.indexOf('0.07'), 1) })
  const stone = main(page).getByRole('button', { name: 'Захват. Пройдено', exact: true })
  await stone.click()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await stone.click()
  await expect(page.getByRole('dialog')).toBeVisible()
})

test('Находка 37: сдаться можно, пока соперник думает, и сразу', async ({ open }) => {
  const page = await open({ hash: 'play', state: progressAt(30, 1) })
  await main(page).getByRole('radio', { name: '13×13', exact: true }).click()
  await main(page).getByRole('button', { name: 'Сесть за доску' }).click()
  const table = new Table(page)
  await expect(table.button('Пас')).toBeEnabled()
  // Пока в углу пусто, соперник отвечает не думая.
  for (const [i, point] of ['cc', 'kk', 'ck', 'kc', 'gg'].entries()) {
    await expect(table.button('Пас')).toBeEnabled({ timeout: 10_000 })
    await table.tap(point)
    await expect.poll(async () => (await openGames(page))[0]?.log.length ?? 0).toBeGreaterThan(i * 2)
  }
  await table.button('Сдаться').click()
  const start = Date.now()
  await table.button('Сдаться').click()
  await expect(table.sheet.getByRole('heading', { name: 'Не в этот раз' })).toBeVisible()
  expect(Date.now() - start).toBeLessThan(900)
})

test('Находка 15: на телефоне мастерская тоже есть, во вкладках аккаунта', async ({ open, page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await open({ hash: 'me' })
  await main(page).getByRole('tab', { name: 'Мастерская' }).click()
  await expect(page).toHaveURL(/#me\/studio$/)
})

test('Находка 38: без сервера ссылка «войти» показывает пояснение, а не форму', async ({ open }) => {
  const page = await open({ hash: 'me/login' })
  await expect(main(page).getByText(/Аккаунты хранит свой сервер/)).toBeVisible()
  await expect(main(page).getByLabel('Логин')).toHaveCount(0)
})
