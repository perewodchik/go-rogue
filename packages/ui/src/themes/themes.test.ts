import { describe, expect, test } from 'vitest'
import { contrast, READABLE, TEXT_PAIRS } from './contrast.ts'
import { neutral, themes, withScheme } from './index.ts'

const all = [neutral, ...themes].flatMap((theme) => [
  { name: theme.name, colors: theme.colors },
  { name: `${theme.name}, ночь`, colors: theme.night.colors },
  { name: `${theme.name}, вечер`, colors: theme.evening.colors },
  // Схему выбирают одну на все районы, поэтому буквы каждой должны читаться на земле любого.
  ...[neutral, ...themes]
    .filter((scheme) => !scheme.dark)
    .flatMap((scheme) => [
      { name: `${theme.name}, схема ${scheme.name}`, colors: withScheme(theme, scheme).colors },
      {
        name: `${theme.name}, схема ${scheme.name} вечером`,
        colors: withScheme(theme.evening, scheme).colors,
      },
    ]),
])

test('у тёмных районов на тропе свои цвета и при тёмной теме', () => {
  const same = themes.filter((theme) => theme.evening === theme).map(({ id }) => id)
  expect(same).toEqual(['salon', 'hall'])
})
describe.each(all)('тема $name', ({ colors }) => {
  test.each(TEXT_PAIRS)('%s читается на %s', (text, surface) => {
    expect(contrast(colors[text], colors[surface])).toBeGreaterThanOrEqual(READABLE)
  })
})
