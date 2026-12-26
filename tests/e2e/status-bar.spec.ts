import type { Page } from '@playwright/test'
import { READER } from '../support/book.ts'
import { expect, test } from '../support/fixtures.ts'

test.use({ viewport: { width: 402, height: 812 }, hasTouch: true, isMobile: true })

/** Средний цвет верхней строки окна: к ней примыкает строка с часами. */
async function topOf(page: Page): Promise<number[]> {
  const shot = await page.screenshot({ clip: { x: 0, y: 0, width: 402, height: 2 } })
  return page.evaluate(async (data) => {
    const image = new Image()
    image.src = `data:image/png;base64,${data}`
    await image.decode()
    const canvas = document.createElement('canvas')
    canvas.width = image.width
    canvas.height = 1
    const pen = canvas.getContext('2d')!
    pen.drawImage(image, 0, 0)
    const { data: dots } = pen.getImageData(0, 0, canvas.width, 1)
    const sum = [0, 0, 0]
    dots.forEach((value, i) => i % 4 < 3 && (sum[i % 4]! += value))
    return sum.map((value) => value / canvas.width)
  }, shot.toString('base64'))
}

/** Насколько строка с часами отличается от того, что под ней. */
async function gap(page: Page): Promise<number> {
  const bar = (await page.locator('meta[name=theme-color]').getAttribute('content'))!
  const seen = await topOf(page)
  return Math.max(...seen.map((value, i) => Math.abs(value - parseInt(bar.slice(1 + i * 2, 3 + i * 2), 16))))
}

const SCENES = ['tea', 'market', 'temple', 'port', 'school', 'salon', 'hall', 'pond', 'plain']
for (const scene of SCENES)
  for (const light of [true, false])
    test(`Строка с часами цвета стола: ${scene}, живой свет ${light ? 'есть' : 'выключен'}`, async ({
      open,
    }) => {
      const page = await open({ hash: 'play', state: { ...READER, set: { ...READER.set, scene, light } } })
      await page.getByRole('main').getByRole('button', { name: 'Сесть за доску' }).click()
      await expect(page.locator('[data-stage]')).toBeVisible()
      await expect.poll(() => gap(page)).toBeLessThan(5)
    })

test('Строка с часами цвета места в сцене, а после неё снова цвета тропы', async ({ open }) => {
  const page = await open({ hash: 'trail/tea', state: null })
  const bar = () => page.locator('meta[name=theme-color]').getAttribute('content')
  const sky = await bar()
  await page
    .getByRole('main')
    .getByRole('button', { name: /\. Следующий шаг$/ })
    .click()
  await page.getByRole('dialog').getByRole('button', { name: 'Подойти' }).click()
  await expect(page.getByRole('button', { name: 'Пропустить' })).toBeVisible()
  expect(await bar()).not.toBe(sky)
  await expect.poll(() => gap(page)).toBeLessThan(5)
  await page.keyboard.press('Escape')
  await expect.poll(bar).toBe(sky)
})
