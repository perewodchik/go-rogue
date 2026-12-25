// Черновик оглавления деревом: «Разработка», «Главы».
import { READER } from '../support/book.ts'
import { expect, test } from '../support/fixtures.ts'

test('раскрыта часть, где читали последней, прочитанное посчитано', async ({ open }) => {
  const page = await open({ state: READER, hash: 'dev/contents' })
  const main = page.getByRole('main')
  const opened = main.getByRole('button', { expanded: true })
  await expect(opened).toHaveCount(1)
  await expect(opened).toHaveText(/^Ближний бой\s*1 из \d+$/)
  await expect(main.locator('[aria-current]')).toHaveText(/Лестница/)
  await expect(main.locator('[aria-current]')).toBeInViewport()
  await expect(main.getByText(/^Прочитано 2 из \d+$/)).toBeVisible()

  await main.getByRole('button', { name: /^Азбука/ }).click()
  await expect(opened).toHaveCount(2)
  await opened.nth(1).click()
  await expect(opened).toHaveCount(1)
  await main.getByRole('link', { name: /Дыхания/ }).click()
  await expect(page).toHaveURL(/#book\/manual\//)
})

test('без закладки раскрыта первая часть, на телефоне всё по ширине', async ({ open, page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await open({ state: { ...READER, read: {}, book: {} }, hash: 'dev/contents' })
  const main = page.getByRole('main')
  await expect(main.getByRole('button', { expanded: true })).toHaveText(/^Азбука\s*0 из/)
  expect(await main.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0)
})
