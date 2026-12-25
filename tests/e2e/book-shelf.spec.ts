// Полка на телефоне: слова рядом с книгой не выше самой книги, обе книги видны без прокрутки.
import { manualIndex, notes } from '../../packages/content/src/index.ts'
import { expect, test } from '../support/fixtures.ts'
import { progressAt } from '../support/states.ts'

const longest = (titles: string[]) => titles.sort((a, b) => b.length - a.length)[0]!
const note = longest(notes.map(({ title }) => title).filter((title) => title.length <= 26))
const page = Object.keys(manualIndex).find((id) => manualIndex[id]!.title === 'Жива или мертва')!
const read = Object.fromEntries(
  Object.keys(manualIndex)
    .slice(0, 12)
    .map((id) => [`manual/${id}`, 1]),
)
const base = progressAt(24, 7) as { notes: string[] }
const state = { ...base, notes: [...base.notes, note], read, book: { note, page } }

for (const lang of ['ru', 'en', 'zh'])
  test(`Полка с закладками помещается на телефоне, ${lang}`, async ({ open }) => {
    const page = await open({ state, hash: 'book', lang })
    await expect(page.locator('[data-book] a:has(svg + span)')).toHaveCount(2)
    for (const [width, height] of [
      [360, 640],
      [375, 667],
      [393, 720],
      [393, 852],
      [430, 932],
      [700, 900],
    ] as const) {
      await page.setViewportSize({ width, height })
      const look = () =>
        page.evaluate(() => {
          const heights = [...document.querySelectorAll('[data-book]')].map((book) => {
            const cover = book.querySelector('a')!.getBoundingClientRect()
            const [first, last] = [book.querySelector('h2')!, book.querySelector('ul')!]
            const words = last.getBoundingClientRect().bottom - first.getBoundingClientRect().top
            return Math.round(words - cover.height)
          })
          const { scrollHeight, scrollWidth } = document.documentElement
          return {
            taller: Math.max(...heights, 0),
            down: scrollHeight - innerHeight,
            aside: scrollWidth - innerWidth,
          }
        })
      await expect.soft.poll(look, `${width}×${height}`).toEqual({ taller: 0, down: 0, aside: 0 })
    }
  })
