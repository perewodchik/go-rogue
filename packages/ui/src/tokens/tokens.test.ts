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

test('границы экрана только общие: ширина 380, 600, 760, 980, 1240, 1560, высота 560, 800, 900', () => {
  const allowed = new Set([
    ...[380, 760, 980, 1239, 1559].map((x) => `max-width: ${x}px`),
    ...[601, 761, 981, 1240, 1560].map((x) => `min-width: ${x}px`),
    ...[560, 800].map((x) => `max-height: ${x}px`),
    ...[801, 900].map((x) => `min-height: ${x}px`),
  ])
  const odd = files
    .filter((file) => file.endsWith('.css'))
    .flatMap((file) =>
      [...read(file).matchAll(/@media[^{]+/g)].flatMap(([query]) =>
        [...query.matchAll(/(?:min|max)-(?:width|height): \d+px/g)]
          .filter(([edge]) => !allowed.has(edge))
          .map(([edge]) => `${file.slice(ROOT.length + 1)}: ${edge}`),
      ),
    )
  expect(odd).toEqual([])
})
