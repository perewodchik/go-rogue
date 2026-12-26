// Замечания 51–59 от 25.12.2026: записки, курс, кольцо записок, камни в задачах.
import type { Page } from '@playwright/test'
import { expect, test } from '../support/fixtures.ts'
import { progressAt } from '../support/states.ts'

const main = (page: Page) => page.getByRole('main')
const FAR = progressAt(30, 1)

test('Замечания 51 и 52: записки лежат внахлёст, а следующая выглядывает из-под открытой', async ({
  open,
}) => {
  const page = await open({ state: FAR, hash: 'dev/notes' })
  await main(page).getByRole('radio', { name: 'Все готовые' }).click()
  const cards = main(page).getByRole('list', { name: 'Старый рынок' }).getByRole('listitem')
  const [one, two] = [(await cards.nth(0).boundingBox())!, (await cards.nth(1).boundingBox())!]
  expect(two.x).toBeLessThan(one.x + one.width)
  await cards.nth(0).getByRole('link').click()
  const title = main(page).getByRole('heading', { level: 1 })
  const first = await title.textContent()
  const next = main(page).getByRole('navigation', { name: 'Записки' }).getByRole('link')
  const [upper, under] = [
    (await main(page).locator('[data-upper]').boundingBox())!,
    (await main(page).locator('[data-under]').boundingBox())!,
  ]
  expect(under.x + under.width).toBeGreaterThan(upper.x + upper.width + 30)
  const name = (await next.last().textContent())!
  await next.last().click()
  await expect(title).toHaveText(name)
  await expect(next).toHaveCount(2)
  await next.first().click()
  await expect(title).toHaveText(first!)
})

test('Замечание 56: на телефоне занятия курса это номера, слова одного выбранного', async ({
  open,
  page,
}) => {
  await page.setViewportSize({ width: 400, height: 796 })
  await open({ state: FAR, hash: 'drills/course' })
  const lesson = (name: string) => main(page).getByRole('heading', { name, level: 3, exact: true })
  const numbers = main(page).getByRole('button', { name: /^Занятие \d/ })
  await expect(numbers).toHaveCount(6)
  await expect(lesson('Пустые углы')).toBeVisible()
  await expect(lesson('Что срочно')).toBeHidden()
  await numbers.nth(2).click()
  await expect(lesson('Что срочно')).toBeVisible()
  await expect(lesson('Пустые углы')).toBeHidden()
  const tops = await numbers.evaluateAll((all) => all.map((one) => one.getBoundingClientRect().top))
  expect(new Set(tops).size).toBe(1)
  await main(page).getByRole('link', { name: 'Открыть занятие' }).click()
  await expect(main(page).getByRole('heading', { level: 1 })).toHaveText('Что срочно')
  await main(page).getByRole('link', { name: 'Занятие 4', exact: true }).click()
  await expect(main(page).getByRole('heading', { level: 1 })).toHaveText('Куда расти')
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

test('Замечание 59: над темами сказано, что значат камни', async ({ open }) => {
  const page = await open({ state: FAR, hash: 'drills' })
  const legend = main(page).getByRole('region', { name: 'Как читать камни' })
  await expect(legend.getByRole('listitem')).toHaveCount(4)
  await expect(
    main(page)
      .getByRole('img', { name: /^Ступень \d из \d$/ })
      .first(),
  ).toHaveAttribute('title', /^Ступень/)
})
