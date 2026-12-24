// npm run i18n:move: русскую фразу поправили, и её перевод потерялся. Находит его и переносит к новой фразе.
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type { Dictionary } from '../src/dictionaries.ts'
import { flaw } from './rules.ts'
import { matchMoved } from './similar.ts'
import { collectQuoted, collectSources } from './sources.ts'

const PARTS = ['ui', 'content', 'world', 'manual']
const sources = collectSources()
const quoted = collectQuoted()

for (const lang of ['en', 'zh'] as const) {
  const files = PARTS.map((part) => {
    const path = resolve(import.meta.dirname, `../locales/${lang}/${part}.json`)
    return { path, words: JSON.parse(readFileSync(path, 'utf8')) as Dictionary }
  })
  const known = new Set(files.flatMap(({ words }) => Object.keys(words)))
  const missing = [...sources].filter((key) => !known.has(key))
  const lost = [...known].filter((key) => !sources.has(key) && !quoted.has(key))
  const moved = matchMoved(lost, missing)
  for (const { path, words } of files) {
    if (!Object.keys(words).some((key) => moved.has(key))) continue
    const next = Object.fromEntries(
      Object.entries(words).map(([key, translation]) => {
        const to = moved.get(key)
        // Другие подстановки или число форм: такой перевод надо править руками.
        return [to && !flaw(lang, to, translation) ? to : key, translation]
      }),
    )
    writeFileSync(path, `${JSON.stringify(next, null, 2)}\n`)
  }
  console.log(`${lang}: перенесено ${moved.size}. Прочтите их: смысл мог измениться`)
  for (const [from, to] of moved) console.log(`  ${from}\n  → ${to}`)
}
