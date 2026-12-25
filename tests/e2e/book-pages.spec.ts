// Страницы учебника: номера через всю книгу и чистая посадка листа.
import type { Page } from '@playwright/test'
import { edge, READER } from '../support/book.ts'
import { expect, test } from '../support/fixtures.ts'

const FULL = { width: 1920, height: 911 }
const main = (page: Page) => page.getByRole('main')
const number = (page: Page) => main(page).locator('[data-number]').first()

test('Замечания 46 и 47: номера страниц идут подряд через главы, оглавление тоже считается', async ({
  open,
}) => {
  const page = await open({ hash: 'book/manual/c1', state: READER })
  await page.setViewportSize(FULL)
  await expect(number(page)).toHaveText('1')
  // Вся первая часть: восемь глав и оглавление следующей.
  for (let next = 3; !page.url().endsWith('/link') && next < 200; next += 2) {
    await edge(page, 'onward').click()
    await expect(number(page)).toHaveText(`${next}`)
    await expect(main(page).locator('[data-number]').last()).toHaveText(`${next + 1}`)
  }
  await expect(page).toHaveURL(/#book\/manual\/link$/)
})

test('Замечание 45: лист лёг, и страница под ним такая же', async ({ open }) => {
  const page = await open({ hash: 'book/manual/nine', state: READER })
  await page.setViewportSize(FULL)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await expect(edge(page, 'onward')).toBeVisible()
  // Останавливаем растворение листа в самом начале: он ещё целиком поверх страницы.
  await page.evaluate(() => {
    const animate = Element.prototype.animate
    Element.prototype.animate = function (...args) {
      const motion = animate.apply(this, args)
      if (this instanceof HTMLElement && 'flip' in this.dataset) {
        motion.pause()
        Object.assign(window, { melting: motion })
      }
      return motion
    }
  })
  const area = (await main(page).locator('[data-leaves]').boundingBox())!
  await edge(page, 'onward').click()
  await page.waitForFunction(() => 'melting' in window)
  await page.mouse.move(5, 500)
  const laid = await page.screenshot({ clip: area })
  await page.evaluate(() => (window as never as { melting: Animation }).melting.finish())
  await expect(main(page).locator('[data-flip]')).toHaveCount(0)
  const own = await page.screenshot({ clip: area })
  expect(await differs(page, laid, own)).toBeLessThan(0.004)
})
/** Доля точек, которые заметно отличаются. */
const differs = (page: Page, ...shots: Buffer[]) =>
  page.evaluate(
    async (sources) => {
      const [one, two] = await Promise.all(
        sources.map(async (source) => {
          const image = await createImageBitmap(await (await fetch(source)).blob())
          const pen = new OffscreenCanvas(image.width, image.height).getContext('2d')!
          pen.drawImage(image, 0, 0)
          return pen.getImageData(0, 0, image.width, image.height).data
        }),
      )
      let count = 0
      for (let i = 0; i < one!.length; i += 4)
        if (Math.abs(one![i]! - two![i]!) + Math.abs(one![i + 1]! - two![i + 1]!) > 60) count++
      return count / (one!.length / 4)
    },
    shots.map((shot) => `data:image/png;base64,${shot.toString('base64')}`),
  )
