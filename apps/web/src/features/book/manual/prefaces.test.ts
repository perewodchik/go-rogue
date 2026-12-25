import { loadManual } from '@tropa/content'
import { loadDictionary } from '@tropa/i18n'
import { expect, it } from 'vitest'
import { prefaces } from './prefaces.ts'

it('вступление есть у каждой части и переведено', async () => {
  const { parts } = await loadManual()
  expect(Object.keys(prefaces)).toEqual(parts.map(({ id }) => id))
  for (const lang of ['en', 'zh'] as const) {
    const words = await loadDictionary(lang)
    for (const text of Object.values(prefaces).flat()) expect(words[text], text).toBeTruthy()
  }
})
