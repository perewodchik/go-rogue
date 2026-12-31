// Записки: подписи соседних записок под открытой.
import { notes } from '../../packages/content/src/index.ts'
import { ALL_NOTES } from '../support/book.ts'
import { expect, test } from '../support/fixtures.ts'

const NOTES = { ru: 'Записки', en: 'Notes', zh: '字条' }
for (const lang of ['ru', 'en', 'zh'] as const)
  test(`Соседние записки подписаны в одну строку, ${lang}`, async ({ open }) => {
    // Каждая записка на четырёх ширинах: с каждой главой их больше.
    test.slow()
    const page = await open({ hash: 'book/notes/1', state: ALL_NOTES, lang })
    for (const width of [1920, 1440, 1024, 390]) {
      await page.setViewportSize({ width, height: 911 })
      for (let at = 1; at <= notes.length; at++) {
        await page.evaluate((hash) => (location.hash = hash), `book/notes/${at}`)
        const tall = await page
          .getByRole('main')
          .getByRole('navigation', { name: NOTES[lang] })
          .locator('b')
          .evaluateAll((spans) =>
            spans
              .filter((span) => span.clientHeight > 1.7 * parseFloat(getComputedStyle(span).fontSize))
              .map((span) => span.textContent),
          )
        expect(tall, `${width}, записка ${at}`).toEqual([])
      }
    }
  })
