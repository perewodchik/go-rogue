import { ALL_NOTES } from '../support/book.ts'
import { expect, test } from '../support/fixtures.ts'

test.use({ hasTouch: true, isMobile: true })

// С тропы в книгу: слева стрелка назад, справа значок тропы, и всё это в одну строку и в ширину окна.
const PAGES = ['book/notes/1', 'book/notes/30', 'book/notes', 'book/manual', 'book/manual/side']
for (const width of [375, 402])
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
      const step = bar.locator('a, button').first()
      await expect(step.locator('svg + span')).toBeVisible()
      expect((await step.boundingBox())!.x, hash).toBeLessThan(16)
      expect(height, hash).toBeLessThanOrEqual(60)
      expect(over, hash).toBeLessThanOrEqual(width)
    }
  })

for (const lang of ['ru', 'en', 'zh'])
  test(`Телефон: в оглавлении стрелка, название в середине, значок тропы справа, ${lang}`, async ({
    open,
  }) => {
    // Книгу открыли по ссылке, а не с тропы: значок всё равно есть.
    const page = await open({ hash: 'book/manual', state: ALL_NOTES, lang })
    const bar = page.getByRole('main').locator('div:has(> a[href*="trail"])')
    for (const width of [375, 390])
      for (const hash of ['book/manual', 'book/notes', 'book/manual/side', 'book/notes/1']) {
        await page.setViewportSize({ width, height: 812 })
        await page.evaluate((to) => (location.hash = to), hash)
        const trail = bar.locator('a[href*="trail"]')
        await expect(trail).toBeVisible()
        const box = (await trail.boundingBox())!
        expect.soft(box.width, hash).toBe(44)
        // Лист записки чуть шире страницы справочника.
        expect.soft(width - box.x - box.width, hash).toBe(hash.includes('notes') ? 14 : 16)
        const texts = bar.locator('p, h1, b, a:first-child > span')
        const right = await texts.evaluateAll((all) =>
          Math.max(
            ...all.map((one) => {
              const words = document.createRange()
              words.selectNode(one.lastChild!)
              const edge = Math.min(words.getBoundingClientRect().right, one.getBoundingClientRect().right)
              return one.clientWidth > 1 ? edge : 0
            }),
          ),
        )
        expect.soft(right, `${hash} ${width}: текст не заходит на значок`).toBeLessThan(box.x)
        if (hash !== 'book/manual') continue
        const title = (await bar.locator('div').boundingBox())!
        expect.soft(Math.abs(title.x + title.width / 2 - width / 2), hash).toBeLessThan(1)
        expect.soft((await bar.getByRole('link').first().boundingBox())!.width, hash).toBe(52)
      }
    await page.getByRole('main').locator('a[href*="trail"]').click()
    await expect(page.locator('[data-land]').first()).toBeVisible()
  })
