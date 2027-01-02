// «Практика»: стол с разминкой, сборниками и темами, сборник частями и секциями.
import type { Page } from '@playwright/test'
import { main } from '../support/corner-lesson.ts'
import { expect, test } from '../support/fixtures.ts'
import { solve } from '../support/life.ts'
import { progressAt } from '../support/states.ts'
import { Table } from '../support/table.ts'

const HASH = 'drills'
const state = progressAt(60, 1)
const byTopic = (page: Page) => main(page).getByRole('region', { name: 'По темам' })

for (const name of ['Начать разминку', /^Сеть/, /^Две слабые группы/])
  test(`за стол отсюда: ${String(name)}`, async ({ open }) => {
    const page = await open({ hash: HASH, state })
    await main(page).getByRole('button', { name }).click()
    await expect(new Table(page).board).toBeVisible()
  })

/** Решены 1–50, кроме пропущенных 7 и 20. */
const skipping = {
  ...state,
  read: {
    ...state.read,
    ...Object.fromEntries(
      Array.from({ length: 50 }, (_, i) => i + 1)
        .filter((n) => n !== 7 && n !== 20)
        .map((n) => [`life/${n}`, 1 as const]),
    ),
  },
}
const problem = (page: Page, n: number) => page.getByText(`Задача ${n}`, { exact: true })

test('сборник: нажимается целиком, и название, и стопка', async ({ open }) => {
  const page = await open({ hash: HASH, state: skipping })
  const cho = main(page)
    .getByRole('listitem')
    .filter({ has: page.getByRole('heading', { name: 'Жизнь и смерть' }), hasText: 'Решено' })
  await expect(cho.getByText(/^Решено 48 из/)).toBeVisible()
  await expect(cho.getByRole('button')).toHaveCount(1)
  // По рисунку карточки, а не по кнопке.
  await cho.click({ position: { x: 90, y: 150 } })
  await expect(page).toHaveURL(/#drills\/life$/)
})

for (const width of [1280, 375])
  test.describe(`сборник частями, ${width}`, () => {
    test.use({ viewport: { width, height: 800 }, hasTouch: width < 760 })
    const enter = async (page: Page) => {
      const button = (name: string | RegExp) => main(page).getByRole('button', { name })
      await button('Жизнь и смерть').click()
      return button
    }
    const solved = (numbers: number[]) => ({
      ...state,
      read: { ...state.read, ...Object.fromEntries(numbers.map((n) => [`life/${n}`, 1 as const])) },
    })

    test('продолжить и закрыть пропущенные', async ({ open }) => {
      const page = await open({ hash: HASH, state: skipping })
      const button = await enter(page)
      await button('Пропущенные: 2').click()
      await expect(problem(page, 7)).toBeVisible()
      await page.getByRole('button', { name: 'Список' }).click()
      // Вернулись к секции, из которой ушли.
      await expect(button('Задачи 1–25')).toHaveAttribute('aria-current', 'true')
      await button('Продолжить').click()
      await expect(problem(page, 51)).toBeVisible()
    })

    test('подпись короткая, откуда позиции говорит подсказка', async ({ open }) => {
      const page = await open({ hash: HASH, state: skipping })
      const button = await enter(page)
      const source = main(page).getByText(/^Позиции: Чо Чикун/)
      await expect(source).toHaveCount(0)
      await (width < 760 ? button(/^Чо Чикун/).tap() : button(/^Чо Чикун/).hover())
      const box = (await source.boundingBox())!
      expect(box.x).toBeGreaterThanOrEqual(0)
      expect(box.x + box.width).toBeLessThanOrEqual(width)
    })

    test('секция видна целиком, без прокрутки', async ({ open }) => {
      const page = await open({ hash: HASH, state: skipping })
      const button = await enter(page)
      await expect(button(/^Задача 7[1-5]\./)).toHaveCount(5)
      const last = (await button(/^Задача 75\./).boundingBox())!
      // На телефоне снизу ещё полоса разделов.
      expect(last.y + last.height).toBeLessThanOrEqual(width < 760 ? 730 : 800)
    })

    test('часть, секция, задача', async ({ open }) => {
      const page = await open({ hash: HASH, state: skipping })
      const button = await enter(page)
      await expect(main(page).getByRole('button', { name: 'Часть 1', exact: true })).toHaveAttribute(
        'aria-current',
        'true',
      )
      await expect(button('Задачи 51–75')).toHaveAttribute('aria-current', 'true')
      // Задачи 101 нет, но место её на виду и говорит почему.
      await button('Часть 2').click()
      await (width < 760 ? button(/^Задача 101\./).tap() : button(/^Задача 101\./).hover())
      await expect(main(page).getByText(/^Задачи пока нет/)).toBeVisible()
      await button('Часть 6').click()
      await button('Задачи 526–550').click()
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
      await main(page)
        .getByRole('button', { name: /^Задача 5\d\d\. (Убейте|Спасите|Снимите)/ })
        .first()
        .click()
      await expect(new Table(page).board).toBeVisible()
    })

    test('решили последнюю в секции: её итог, дальше следующая', async ({ open }) => {
      const but3 = Array.from({ length: 25 }, (_, i) => i + 1).filter((n) => n !== 3)
      const page = await open({ hash: HASH, state: solved(but3), hurry: 8 })
      const button = await enter(page)
      await expect(button('Задачи 1–25')).toContainText('24/25')
      await button('Задачи 1–25').click()
      await button(/^Задача 3\./).click()
      const table = new Table(page)
      await solve(table, 3)
      await expect(table.sheet.getByText('Решено 25 из 25')).toBeVisible()
      await table.button('Посмотреть итог').click()
      await expect(table.sheet.getByRole('heading', { name: 'Задачи 1–25 решены!' })).toBeVisible()
      await table.button('Дальше').click()
      await expect(problem(page, 26)).toBeVisible()
      // Вернулись уже к секции, до которой дошли.
      await page.getByRole('button', { name: 'Список' }).click()
      await expect(button('Задачи 26–50')).toHaveAttribute('aria-current', 'true')
    })
  })

test('закрытая тема на виду, но не нажимается', async ({ open }) => {
  const page = await open({ hash: HASH, state })
  await expect(byTopic(page).getByText('Большая доска')).toBeVisible()
  await expect(byTopic(page).getByRole('button', { name: 'Большая доска' })).toHaveCount(0)
})

test('у новичка тем ещё нет, есть сборники и дорога на тропу', async ({ open }) => {
  const page = await open({ hash: HASH })
  await expect(main(page).getByRole('heading', { name: 'Жизнь и смерть' })).toBeVisible()
  await expect(byTopic(page)).toHaveCount(0)
  await main(page).getByRole('button', { name: 'На тропу' }).click()
  await expect(page).toHaveURL(/trail/)
})

test('на телефоне стол не шире экрана', async ({ open }) => {
  const page = await open({ hash: HASH, state })
  await page.setViewportSize({ width: 375, height: 740 })
  await expect(byTopic(page)).toBeVisible()
  expect(await main(page).evaluate((page) => page.scrollWidth - page.clientWidth)).toBe(0)
})
