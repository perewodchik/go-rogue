// Клавиатура: до всего можно дойти, у каждой остановки есть имя, выбранное обведено.
import { expect, test } from '../support/fixtures.ts'
import { progressAt } from '../support/states.ts'

const state = progressAt(24, 7, { fix: 2 })
const HASHES = [
  'trail',
  'book',
  'book/notes',
  'book/manual',
  'drills',
  'play',
  'play/friend',
  'dev',
  'dev/design/controls',
  'dev/contents',
  'dev/bots',
  'me',
  'me/skills',
  'me/studio',
  'me/games',
  'me/settings',
  'me/login',
]

for (const hash of HASHES)
  test(`О-7 клавишей Tab: «${hash}»`, async ({ open }) => {
    const page = await open({ state, hash })
    const stops: { id: string; name: string; isRinged: boolean }[] = []
    for (let i = 0; i < 120; i++) {
      await page.keyboard.press('Tab')
      const stop = await page.evaluate(() => {
        const at = document.activeElement as HTMLElement
        if (at === document.body) return null
        at.dataset['stop'] ??= String(document.querySelectorAll('[data-stop]').length)
        const { outlineStyle, outlineWidth, boxShadow } = getComputedStyle(at)
        const label = (at as HTMLInputElement).labels?.[0]?.textContent
        const name = at.getAttribute('aria-label') || label || at.title || at.innerText
        return {
          id: at.dataset['stop'],
          name: name.trim(),
          isRinged: (outlineStyle !== 'none' && parseFloat(outlineWidth) > 0) || boxShadow !== 'none',
        }
      })
      if (!stop || stop.id === stops[0]?.id) break
      stops.push(stop)
    }
    expect(stops.length).toBeGreaterThan(6)
    expect(stops.filter(({ name }) => !name)).toEqual([])
    expect(stops.filter(({ isRinged }) => !isRinged)).toEqual([])
  })
