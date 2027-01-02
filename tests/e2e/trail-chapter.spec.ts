// Сводка главы и тропа при тёмной теме.
import type { Page } from '@playwright/test'
import { expect, test } from '../support/fixtures.ts'
import { progressAt, ROUTE } from '../support/states.ts'

const at = (id: string, extra = {}) => ({ ...progressAt(ROUTE.indexOf(id), 1), fix: [], ...extra })
const main = (page: Page) => page.getByRole('main')

const percent = (page: Page) => main(page).getByRole('button', { name: /^Глава пройдена на \d+ %$/ })
const summary = (page: Page) => main(page).getByRole('dialog', { name: 'Сводка главы' })

test('Сводка главы: свёрнута до процента, строка ведёт к первому несделанному', async ({ open }) => {
  const page = await open({ state: at('0.07') })
  await expect(main(page).getByText('Хозяин: Горо, новичок')).toBeVisible()
  // Процент только в кольце у дороги, под названием главы его нет.
  await expect(percent(page)).toHaveCount(1)
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(percent(page)).toHaveText([/^\d+ %$/])
  await expect(summary(page)).toHaveCount(0)
  await percent(page).first().click()
  await expect(summary(page).getByRole('listitem')).toHaveCount(6)
  await page.keyboard.press('Escape')
  await expect(summary(page)).toBeHidden()
  await percent(page).first().click()
  await summary(page)
    .getByRole('button', { name: /^Справочник/ })
    .click()
  await expect(page).toHaveURL(/#book\/manual\//)
})

for (const width of [1440, 390])
  test(`Сводка главы: кольцо у ворот раскрывает её вверх, ширина ${width}`, async ({ open }) => {
    const page = await open({ state: at('0.07') })
    await page.setViewportSize({ width, height: 844 })
    // Дорога перекладывается под новую ширину и сама прокручивается к своему шагу: ждём, пока всё встанет.
    await page.reload()
    const ring = percent(page).last()
    const toEnd = async () => {
      await main(page).evaluate((page) => page.scrollTo({ top: page.scrollHeight, behavior: 'instant' }))
      await page.waitForTimeout(300)
      await expect(ring).toBeInViewport({ timeout: 300 })
    }
    await expect(toEnd).toPass()
    await ring.click()
    await expect(summary(page)).toBeVisible()
    const [list, button] = await Promise.all([summary(page).boundingBox(), ring.boundingBox()])
    expect(list!.y).toBeGreaterThan(0)
    expect(list!.y + list!.height).toBeLessThan(button!.y)
    expect(list!.x).toBeGreaterThanOrEqual(0)
    expect(list!.x + list!.width).toBeLessThanOrEqual(width)
    await ring.click()
    await expect(summary(page)).toHaveCount(0)
  })

/** Насколько светлая бумага карточек, от 0 до 255. */
const paper = (page: Page) =>
  page.evaluate(() => {
    const probe = document.body.appendChild(document.createElement('i'))
    probe.style.background = 'var(--paper)'
    const [red = 0] = getComputedStyle(probe).backgroundColor.match(/\d+/g)!.map(Number)
    probe.remove()
    return red
  })

test('Тёмная тема: тропа остаётся светлой, книга темнеет', async ({ open }) => {
  const page = await open({ state: at('0.07') })
  await expect(main(page).getByRole('button', { name: /Следующий шаг$/ })).toBeVisible()
  const day = await paper(page)
  await page.emulateMedia({ colorScheme: 'dark' })
  await expect.poll(() => paper(page)).toBeLessThan(day)
  expect(await paper(page)).toBeGreaterThan(180)
  await page.goto(page.url().replace(/#.*/, '#book'))
  await expect.poll(() => paper(page)).toBeLessThan(90)
})

test('Портрет в меню при наведении остаётся плоским', async ({ open }) => {
  const page = await open({ state: at('0.07') })
  const face = page.getByRole('button', { name: 'Аккаунт', exact: true })
  for (const width of [1280, 1000, 390]) {
    await page.setViewportSize({ width, height: 844 })
    for (const isCurrent of [false, true]) {
      if (isCurrent) await face.click()
      await page.mouse.move(0, 0)
      await face.hover()
      await expect(face).toHaveCSS('box-shadow', 'none')
    }
    await page.goBack()
  }
})

test('Стрелка у названия главы плоская и при наведении', async ({ open }) => {
  const page = await open({ state: at('0.07') })
  const title = main(page).getByRole('heading', { level: 1 }).getByRole('button')
  await title.hover()
  await expect(title.locator('i')).toHaveCSS('box-shadow', 'none')
  await title.click()
  await expect(title.locator('i')).toHaveCSS('box-shadow', 'none')
})
