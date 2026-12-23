// Словари перенесены из прототипа без потерь.
import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { loadDictionary } from '../../packages/i18n/src/index.ts'

test.each(['en', 'zh'] as const)('словарь %s совпадает с прототипом', async (lang) => {
  const old: Record<string, string> = {}
  const i18n = { add: (_: string, part: object) => Object.assign(old, part) }
  for (const part of ['ui', 'content', 'world', 'manual']) {
    const file = `design/concepts/tropa/js/i18n/${lang}/${part}.js`
    new Function('Tropa', readFileSync(file, 'utf8'))({ i18n })
  }
  expect(await loadDictionary(lang)).toEqual(old)
})
