// Замечания 51–59 от 25.12.2026: записки, курс, кольцо записок. И счёт решённого в темах.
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
  expect(two.x).toBeGreaterThanOrEqual(one.x + one.width)
  expect(Math.abs(two.y - one.y)).toBeLessThan(1)
  await cards.nth(0).getByRole('button').click()
  const title = main(page).getByRole('heading', { level: 1 })
  const first = await title.textContent()
  const next = main(page).getByRole('navigation', { name: 'Записки' }).getByRole('button')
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

test('У тем в «Задачах» и в профиле счёт решённого, а не камни ступеней', async ({ open }) => {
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

/** Ведёт лист пальцем на dx точек и отпускает. */
async function swipe(page: Page, dx: number) {
  const session = await page.context().newCDPSession(page)
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', x?: number) =>
    session.send('Input.dispatchTouchEvent', { type, touchPoints: x === undefined ? [] : [{ x, y: 420 }] })
  const from = dx < 0 ? 330 : 60
  await touch('touchStart', from)
  for (let i = 1; i <= 8; i++) await touch('touchMove', from + (dx * i) / 8)
  // Палец постоял: лист решает по месту, а не по скорости.
  await page.waitForTimeout(150)
  await touch('touchEnd')
}

for (const motion of ['reduce', 'no-preference'] as const)
  test(`Записки на телефоне листают пальцем и кнопками внизу, движение ${motion}`, async ({ open }) => {
    const page = await open({ state: FAR, hash: 'dev/notes' })
    await page.emulateMedia({ reducedMotion: motion })
    await page.setViewportSize({ width: 400, height: 796 })
    await main(page).getByRole('radio', { name: 'Все готовые' }).click()
    await main(page).locator('[data-note]').first().click()
    const title = main(page).getByRole('heading', { level: 1 })
    const turns = main(page).getByRole('navigation', { name: 'Записки' }).getByRole('button')
    await expect(turns).toHaveCount(1)
    const [first, second] = [(await title.textContent())!, (await turns.textContent())!]
    await expect(turns).toBeInViewport({ ratio: 1 })
    await swipe(page, -40)
    await expect(main(page).locator('[data-turning]')).toHaveCount(0)
    await expect(title).toHaveText(first)
    await swipe(page, -240)
    await expect(title).toHaveText(second)
    await swipe(page, 240)
    await expect(title).toHaveText(first)
    // Прокрутили до конца: следующая открывается с начала.
    await main(page).evaluate((place) => (place.scrollTop = place.scrollHeight))
    await turns.click()
    await expect(title).toHaveText(second)
    expect(await main(page).evaluate((place) => place.scrollTop)).toBe(0)
    await expect(main(page).locator('[data-turning]')).toHaveCount(0)
  })
