// Черновик новой «Практики» в «Разработке» и примерка черновиков на месте разделов.
import type { Page } from '@playwright/test'
import { main } from '../support/corner-lesson.ts'
import { expect, test } from '../support/fixtures.ts'
import { progressAt } from '../support/states.ts'
import { Table } from '../support/table.ts'

const HASH = 'dev/practice'
const state = progressAt(60, 1)
const diary = (page: Page) => main(page).getByRole('region', { name: 'По темам' })
const tab = (page: Page, name: string) =>
  page.getByRole('navigation', { name: 'Разделы' }).getByRole('button', { name })

for (const name of ['Начать разминку', /^Сеть/, /^Две слабые группы/])
  test(`за стол отсюда: ${String(name)}`, async ({ open }) => {
    const page = await open({ hash: HASH, state })
    await main(page).getByRole('button', { name }).click()
    await expect(new Table(page).board).toBeVisible()
  })

test('сборник: продолжить с нерешённой, перейти к сотне, открыть список', async ({ open }) => {
  const page = await open({
    hash: HASH,
    state: { ...state, read: { ...state.read, 'life/1': 1, 'life/2': 1 } },
  })
  const cho = main(page)
    .getByRole('listitem')
    .filter({ has: page.getByRole('heading', { name: 'Жизнь и смерть' }) })
  await expect(cho.getByText(/^Решено 2 из/)).toBeVisible()
  await expect(cho.getByRole('button', { name: /^3 / })).toBeVisible()
  await cho.getByRole('button', { name: 'Открыть список' }).click()
  await expect(page).toHaveURL(/drills\/life/)
  await page.goBack()
  await cho.getByRole('button', { name: 'Задачи 201–300' }).click()
  await expect(new Table(page).board).toBeVisible()
  await expect(page.getByText(/20\d/).first()).toBeVisible()
})

test('закрытая тема записана в тетради, но не нажимается', async ({ open }) => {
  const page = await open({ hash: HASH, state })
  await expect(diary(page).getByText('Большая доска')).toBeVisible()
  await expect(diary(page).getByRole('button', { name: 'Большая доска' })).toHaveCount(0)
})

test('у новичка тетради ещё нет, есть сборники и дорога на тропу', async ({ open }) => {
  const page = await open({ hash: HASH })
  await expect(main(page).getByRole('heading', { name: 'Жизнь и смерть' })).toBeVisible()
  await expect(diary(page)).toHaveCount(0)
  await main(page).getByRole('button', { name: 'На тропу' }).click()
  await expect(page).toHaveURL(/trail/)
})

test('черновик встаёт на место «Практики» во весь экран и уходит обратно', async ({ open, site }) => {
  const page = await open({ hash: HASH, state })
  await main(page).getByRole('button', { name: 'Открыть на весь экран' }).click()
  await expect(page).toHaveURL(/#drills$/)
  await expect(tab(page, 'Практика')).toHaveAttribute('aria-current', 'page')
  await expect(diary(page)).toBeVisible()
  await page.reload()
  await expect(diary(page)).toBeVisible()

  await tab(page, 'Разработка').click()
  await page.getByRole('tab', { name: 'Практика' }).click()
  await main(page).getByRole('button', { name: 'Вернуть прежний раздел' }).click()
  await tab(page, 'Практика').click()
  await expect(main(page).getByRole('heading', { name: 'По темам' })).toBeVisible()
  await expect(diary(page)).toHaveCount(0)

  // Не разработчик черновика не видит, даже если раньше включил его.
  await tab(page, 'Разработка').click()
  await page.getByRole('tab', { name: 'Практика' }).click()
  await main(page).getByRole('button', { name: 'Открыть на весь экран' }).click()
  await page.goto(`${site}?debug=0#drills`)
  await expect(main(page).getByRole('heading', { name: 'По темам' })).toBeVisible()
})

test('«Знания» встают на место «Книги», в меню новое название', async ({ open }) => {
  const page = await open({ hash: 'dev/knowledge', state })
  await main(page).getByRole('button', { name: 'Открыть на весь экран' }).click()
  await expect(page).toHaveURL(/#book$/)
  await expect(tab(page, 'Знания')).toHaveAttribute('aria-current', 'page')
  await expect(main(page).getByRole('heading', { name: 'Курсы' })).toBeVisible()
})

test('на телефоне стол не шире экрана', async ({ open }) => {
  const page = await open({ hash: HASH, state })
  await page.setViewportSize({ width: 375, height: 740 })
  await main(page).getByRole('button', { name: 'Открыть на весь экран' }).click()
  await expect(diary(page)).toBeVisible()
  expect(await main(page).evaluate((page) => page.scrollWidth - page.clientWidth)).toBe(0)
})
