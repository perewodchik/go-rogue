// Опечатка в имени переменной не видна глазу: браузер молча берёт запасное значение.
import { globSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { expect, test } from 'vitest'

const ROOT = resolve(import.meta.dirname, '../../../..')
const TOKENS = join(ROOT, 'packages/ui/src/tokens')
const read = (file: string) => readFileSync(file, 'utf8')
const names = (text: string, search: RegExp) => new Set([...text.matchAll(search)].map(([, name]) => name!))

const files = globSync('{packages,apps}/*/src/**/*.{css,ts,tsx}', { cwd: ROOT }).map((file) =>
  join(ROOT, file),
)
const defined = names(
  files
    .filter((file) => file.startsWith(TOKENS))
    .map(read)
    .join('\n'),
  /(--[\w-]+):/g,
)

test('каждая использованная величина есть на шкале или в исключениях', () => {
  const unknown = files.flatMap((file) =>
    [...names(read(file), /var\((--(?:t|s|r|lift|ring|time|z|font)-[\w-]+)/g)]
      .filter((name) => !defined.has(name))
      .map((name) => `${file.slice(ROOT.length + 1)}: ${name}`),
  )
  expect(unknown).toEqual([])
})
