// Черновик оглавления деревом: «Разработка», «Главы».
import { READER } from '../support/book.ts'
import { expect, test } from '../support/fixtures.ts'

test('раскрыта часть, где читали последней, справа её вступление', async ({ open, page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await open({ state: READER, hash: 'dev/contents' })
  const main = page.getByRole('main')
  const opened = main.getByRole('button', { expanded: true })
  await expect(opened).toHaveCount(1)
  await expect(opened).toHaveText(/^Ближний бой\s*1 из \d+$/)
  await expect(main.locator('[aria-current]')).toHaveText(/Лестница/)
  await expect(main.locator('[aria-current]')).toBeInViewport()
  await expect(main.getByText(/^Прочитано 2 из \d+ страниц$/)).toBeVisible()
  await expect(main.getByRole('article')).toContainText('Когда камни касаются друг друга')

  await main.getByRole('button', { name: /^Азбука/ }).click()
  await expect(opened).toHaveCount(1)
  await expect(opened).toHaveText(/^Азбука/)
  await expect(main.getByRole('article')).toContainText('В го ходят по очереди')
  await opened.click()
  await expect(opened).toHaveCount(0)
  await main.getByRole('button', { name: /^Азбука/ }).click()
  await main
    .getByRole('link', { name: /Дыхания/ })
    .first()
    .click()
  await expect(page).toHaveURL(/#book\/manual\//)
})

test('на телефоне нажатая часть остаётся под пальцем, вбок ничего не выезжает', async ({ open, page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await open({ state: { ...READER, read: {}, book: {} }, hash: 'dev/contents' })
  const main = page.getByRole('main')
  await expect(main.getByRole('button', { expanded: true })).toHaveText(/^Азбука\s*0 из/)
  const next = main.getByRole('button', { name: /^Вся доска/ })
  await next.scrollIntoViewIfNeeded()
  const top = async () => Math.round((await next.boundingBox())!.y)
  const before = await top()
  await next.click()
  await expect(next).toHaveAttribute('aria-expanded', 'true')
  await expect(next).toBeInViewport()
  expect(await top()).toBeGreaterThanOrEqual(before - 2)
  expect(await main.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0)
})
