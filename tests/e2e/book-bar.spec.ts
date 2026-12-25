import { ALL_NOTES } from '../support/book.ts'
import { expect, test } from '../support/fixtures.ts'

test.use({ hasTouch: true, isMobile: true })

// С тропы в книгу: слева стрелка назад, справа «На тропу», и всё это в одну строку и в ширину окна.
const PAGES = ['book/notes/1', 'book/notes/30', 'book/notes', 'book/manual', 'book/manual/side']
for (const width of [320, 402])
  test(`Строка над книгой помещается на телефоне шириной ${width}`, async ({ open }) => {
    const page = await open({ hash: 'trail/market', state: ALL_NOTES })
    await page.setViewportSize({ width, height: 812 })
    for (const hash of PAGES) {
      await page.evaluate(() => (location.hash = 'trail/market'))
      await expect(page.locator('[data-land]').first()).toBeVisible()
      await page.evaluate((to) => (location.hash = to), hash)
      const back = page.getByRole('main').getByRole('link', { name: 'На тропу' })
      await expect(back).toBeVisible()
      const bar = back.locator('..')
      const { height, over } = await bar.evaluate((node) => ({
        height: node.getBoundingClientRect().height,
        over: Math.max(...[...node.children].map((item) => item.getBoundingClientRect().right)),
      }))
      const step = bar.getByRole('link').first()
      await expect(step.locator('svg + span')).toBeVisible()
      expect((await step.boundingBox())!.x, hash).toBeLessThan(16)
      expect(height, hash).toBeLessThanOrEqual(60)
      expect(over, hash).toBeLessThanOrEqual(width)
    }
  })
