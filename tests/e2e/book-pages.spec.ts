// Страницы справочника: номера через всю книгу.
import type { Page } from '@playwright/test'
import { edge, READER } from '../support/book.ts'
import { expect, test } from '../support/fixtures.ts'

const FULL = { width: 1920, height: 911 }
const main = (page: Page) => page.getByRole('main')
const number = (page: Page) => main(page).locator('[data-number]').first()

test('Замечания 46 и 47: номера страниц идут подряд через главы, оглавление тоже считается', async ({
  open,
}) => {
  const page = await open({ hash: 'book/manual/c1', state: READER })
  await page.setViewportSize(FULL)
  await expect(number(page)).toHaveText('1')
  // Вся первая часть: восемь глав и оглавление следующей.
  for (let next = 3; !page.url().endsWith('/link') && next < 200; next += 2) {
    await edge(page, 'onward').click()
    await expect(number(page)).toHaveText(`${next}`)
    await expect(main(page).locator('[data-number]').last()).toHaveText(`${next + 1}`)
  }
  await expect(page).toHaveURL(/#book\/manual\/link$/)
})
