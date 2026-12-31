// Медленная сеть: шрифт приходит позже дороги. Открытая карточка шага при этом не закрывается.
import { expect, test } from '../support/fixtures.ts'
import { progressAt } from '../support/states.ts'

test('шрифт опоздал: дорога уже видна, открытая карточка остаётся на месте', async ({ open, context }) => {
  let release = () => {}
  const late = new Promise<void>((done) => (release = done))
  await context.route(/nunito.*\.woff2/, async (route) => {
    await late
    await route.continue()
  })
  const page = await open({ hash: 'trail', state: progressAt(3, 1) })
  const now = page.getByRole('main').locator('[data-now]').getByRole('button').first()
  await expect(now).toBeVisible()
  await now.click()
  const card = page.getByRole('main').getByRole('dialog')
  await expect(card).toBeVisible()
  release()
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(900)
  await expect(card).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(card).toBeHidden()
  await expect(now).toBeVisible()
})
