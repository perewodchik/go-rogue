import { loadManual } from '@tropa/content'
import { expect, test } from 'vitest'
import { firstNumber } from './numbers.ts'
import { pagesOf } from './parts.ts'

test('страницы идут подряд через все главы и оглавления частей', async () => {
  const manual = await loadManual()
  const leaves = new Map(manual.pages.map(({ id }, i) => [id, 1 + (i % 4)]))
  let next = 1
  for (const part of manual.parts) {
    expect(firstNumber(manual, leaves, part)).toBe(next)
    next += 2
    for (const page of pagesOf(manual, part.pages)) {
      expect(firstNumber(manual, leaves, part, page), page.id).toBe(next)
      next += 2 * leaves.get(page.id)!
    }
  }
})
