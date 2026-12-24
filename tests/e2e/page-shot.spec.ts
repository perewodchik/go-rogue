// Снимок к замечанию совпадает с тем, что видно в окне. Сверяем со снимком самого браузера.
import type { Page } from '@playwright/test'
import { FeedbackForm } from '../support/feedback.ts'
import { expect, test } from '../support/fixtures.ts'
import { differentPart } from '../support/same-picture.ts'
import { progressAt, ROUTE } from '../support/states.ts'

// Экран, на котором потерялся низ тропы: замечание 8.
test.use({ viewport: { width: 1481, height: 866 }, deviceScaleFactor: 2.2 })

const scrollTo = (page: Page, part: number) =>
  page.evaluate((part) => {
    const main = document.querySelector('main')!
    main.scrollTop = (main.scrollHeight - main.clientHeight) * part
  }, part)

async function compare(page: Page): Promise<number> {
  const cover = (display: string) =>
    page.evaluate((display) => {
      for (const own of document.querySelectorAll<HTMLElement>('[data-noshot]')) own.style.display = display
    }, display)
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(400)
  await cover('none')
  const real = (await page.screenshot()).toString('base64')
  await cover('')
  const feedback = new FeedbackForm(page)
  await page.keyboard.press('F2')
  await feedback.form.waitFor()
  await feedback.shoot()
  const shot = (await feedback.picture.getAttribute('src'))!
  return differentPart(page, `data:image/png;base64,${real}`, shot)
}

const PLACES: [hash: string, scrolled: number][] = [
  ['trail/tea', 0],
  ['trail/tea', 0.5],
  ['trail/tea', 1],
  ['trail/market', 1],
  ['book', 0.5],
  ['book/manual/ladder', 1],
  ['drills', 1],
  ['play', 1],
  ['me/studio', 1],
  ['me', 1],
  ['me/skills', 1],
]
for (const [hash, scrolled] of PLACES)
  test(`Ф-3 снимок «${hash}», прокручено ${scrolled * 100}%`, async ({ open }) => {
    const page = await open({ hash, state: progressAt(ROUTE.length, 7, { skill: true }) })
    await scrollTo(page, scrolled)
    expect(await compare(page)).toBeLessThan(0.005)
  })
