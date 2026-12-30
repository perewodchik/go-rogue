// Замечания 51–59 от 25.12.2026: записки, курс, кольцо записок. И счёт решённого в темах.
import type { Page } from '@playwright/test'
import { expect, test } from '../support/fixtures.ts'
import { progressAt } from '../support/states.ts'

const main = (page: Page) => page.getByRole('main')
const FAR = progressAt(30, 1)

test('Замечания 51 и 52: карточки лежат ровно, а записки листаются без стопки снизу', async ({ open }) => {
  const page = await open({ state: FAR, hash: 'dev/notes' })
  await main(page).getByRole('radio', { name: 'Все готовые' }).click()
  const cards = main(page).getByRole('list', { name: 'Старый рынок' }).getByRole('listitem')
  const [one, two] = [(await cards.nth(0).boundingBox())!, (await cards.nth(1).boundingBox())!]
  expect(two.x).toBeGreaterThanOrEqual(one.x + one.width)
  expect(Math.abs(two.y - one.y)).toBeLessThan(1)
  // Глава сворачивается по нажатию на заголовок и снова раскрывается.
  const toggle = main(page).getByRole('button', { name: /Старый рынок/ })
  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-expanded', 'false')
  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-expanded', 'true')
  await cards.nth(0).getByRole('button').click()
  const title = main(page).getByRole('heading', { level: 1 })
  const first = await title.textContent()
  await expect(main(page).locator('[data-under]')).toHaveCount(0)
  const next = main(page).getByRole('navigation', { name: 'Записки' }).getByRole('button')
  const name = (await next.last().textContent())!
  await next.last().click()
  await expect(title).toHaveText(name)
  await expect(next).toHaveCount(2)
  await next.first().click()
  await expect(title).toHaveText(first!)
})

test('Замечание 55: кольцо собранных записок у соперника стоит на месте', async ({ open }) => {
  const page = await open({ state: { ...FAR, notes: ['Чёрные и белые камни'] }, hash: 'trail/tea' })
  await main(page).getByRole('heading', { level: 1 }).waitFor()
  const spinning = () =>
    page.evaluate(() =>
      document
        .getAnimations()
        .filter(({ effect }) => effect?.getTiming().iterations === Infinity)
        .filter(({ effect }) => (effect as KeyframeEffect).target instanceof SVGCircleElement),
    )
  expect(await spinning()).toHaveLength(0)
})

test('У тем в «Практике» и в профиле счёт решённого, а не камни ступеней', async ({ open }) => {
  const page = await open({ state: FAR, hash: 'drills' })
  await expect(
    main(page)
      .getByRole('button', { name: /Решено \d+ из \d+/ })
      .first(),
  ).toBeVisible()
  const marks = main(page).getByRole('img', { name: /^Ступень/ })
  await expect(marks).toHaveCount(0)
  await page.goto(page.url().replace(/#.*/, '#me/skills'))
  await expect(main(page).getByRole('button', { name: /^Атари.*Решено \d+ из \d+/ })).toBeVisible()
  await expect(marks).toHaveCount(0)
})

test('Записки на телефоне листаются кнопками внизу и открываются с начала', async ({ open }) => {
  const page = await open({ state: FAR, hash: 'dev/notes' })
  await page.setViewportSize({ width: 400, height: 796 })
  await main(page).getByRole('radio', { name: 'Все готовые' }).click()
  await main(page).locator('[data-note]').first().click()
  const title = main(page).getByRole('heading', { level: 1 })
  const turns = main(page).getByRole('navigation', { name: 'Записки' }).getByRole('button')
  await expect(turns).toHaveCount(1)
  const [first, second] = [(await title.textContent())!, (await turns.textContent())!]
  await expect(turns).toBeInViewport({ ratio: 1 })
  // Прокрутили до конца: следующая открывается с начала.
  await main(page).evaluate((place) => (place.scrollTop = place.scrollHeight))
  await turns.click()
  await expect(title).toHaveText(second)
  expect(await main(page).evaluate((place) => place.scrollTop)).toBe(0)
  await expect(turns).toHaveCount(2)
  await turns.first().click()
  await expect(title).toHaveText(first)
})
