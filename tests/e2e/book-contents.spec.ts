// Оглавление справочника: дерево частей и глав.
import type { Locator, Page } from '@playwright/test'
import { READER } from '../support/book.ts'
import { expect, test } from '../support/fixtures.ts'

const main = (page: Page) => page.getByRole('main')
const link = (page: Page, name: string | RegExp) => main(page).getByRole('link', { name })

test('К-4 оглавление: семь частей, в них 59 страниц, раскрыта та, где закладка', async ({ open }) => {
  const page = await open({ hash: 'book/manual', state: READER })
  await page.setViewportSize({ width: 1440, height: 900 })
  const parts = main(page).getByRole('heading', { level: 3 }).getByRole('button')
  const opened = main(page).getByRole('button', { expanded: true })
  const pages = main(page).getByRole('listitem').getByRole('link')
  const here = pages.and(page.locator('[aria-current]'))
  await expect(main(page).getByRole('heading', { level: 1, name: 'Справочник' })).toBeVisible()
  await expect(parts).toHaveCount(7)
  await expect(opened).toHaveText(/^Ближний бой\s*1 из \d+$/)
  await expect(here).toHaveText(/^Лестница/)
  await expect(here).toBeInViewport()
  // Замечание 42: справа только вступление, глава с закладкой не выделена.
  await expect(link(page, /^Читать дальше/)).toHaveCount(0)
  const paint = (row: Locator) => row.evaluate((node) => getComputedStyle(node).backgroundColor)
  expect(await paint(here)).toBe(await paint(pages.last()))
  await expect(main(page).getByRole('article')).toContainText('Когда камни касаются друг друга')
  await opened.click()
  await expect(opened).toHaveCount(0)
  let all = 0
  for (const [i, part] of (await parts.all()).entries()) {
    await part.click()
    await expect(part).toHaveAttribute('aria-expanded', 'true')
    await expect(opened).toHaveCount(1)
    await expect(page).toHaveURL(i === 1 ? /#book\/manual(\/c2)?$/ : new RegExp(`#book/manual/c${i + 1}$`))
    // Замечание 128: оглавление всегда остаётся в самом начале книги (страницы 1 и 2).
    await expect(main(page).locator('[data-number]').first()).toHaveText('1')
    await expect(main(page).locator('[data-number]').last()).toHaveText('2')
    all += await pages.count()
    await expect(link(page, /^Открыть/)).toHaveCount(0)
  }
  expect(all).toBe(59)
})

test('К-4 на телефоне нажатая часть остаётся под пальцем, вбок ничего не выезжает', async ({ open }) => {
  const page = await open({ hash: 'book/manual', state: { ...READER, read: {}, book: {} } })
  await page.setViewportSize({ width: 375, height: 480 })
  await expect(main(page).getByRole('button', { expanded: true })).toHaveText(/^Азбука\s*0 из/)
  const next = main(page).getByRole('heading', { level: 3 }).getByRole('button').last()
  await next.scrollIntoViewIfNeeded()
  const top = async () => Math.round((await next.boundingBox())!.y)
  const before = await top()
  await next.click()
  await expect(next).toHaveAttribute('aria-expanded', 'true')
  await expect(next).toBeInViewport()
  expect(Math.abs((await top()) - before)).toBeLessThanOrEqual(2)
  expect(await main(page).evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0)
})

test('К-4 со страницы в оглавление той же части, на прежнее место прокрутки', async ({ open }) => {
  const page = await open({ hash: 'book/manual/c2', state: READER })
  await page.setViewportSize({ width: 390, height: 700 })
  const top = () => main(page).evaluate((main) => main.scrollTop)
  await link(page, /^Слабое место группы/).scrollIntoViewIfNeeded()
  await expect.poll(top).toBeGreaterThan(200)
  const was = await top()
  await link(page, /^Слабое место группы/).click()
  await expect(main(page).getByRole('heading', { level: 1, name: 'Слабое место группы' })).toBeVisible()
  await expect(main(page).getByText('Ближний бой 12 из 12')).toBeVisible()
  await link(page, 'Оглавление').click()
  await expect(page).toHaveURL(/#book\/manual\/c2$/)
  await expect(main(page).getByRole('button', { expanded: true })).toHaveText(/^Ближний бой/)
  await expect.poll(top).toBe(was)
})
