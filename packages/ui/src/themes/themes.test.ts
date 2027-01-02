import { describe, expect, test } from 'vitest'
import { contrast, READABLE, TEXT_PAIRS, VISIBLE } from './contrast.ts'
import { schemes, themes, withScheme } from './index.ts'

const all = [...schemes, ...themes].flatMap((theme) => [
  { name: theme.name, colors: theme.colors },
  { name: `${theme.name}, ночь`, colors: theme.night.colors },
  { name: `${theme.name}, вечер`, colors: theme.evening.colors },
  // Схему выбирают одну на все районы, поэтому буквы каждой должны читаться на земле любого.
  ...[...schemes, ...themes]
    .filter((scheme) => !scheme.dark)
    .flatMap((scheme) => [
      { name: `${theme.name}, схема ${scheme.name}`, colors: withScheme(theme, scheme).colors },
      {
        name: `${theme.name}, схема ${scheme.name} вечером`,
        colors: withScheme(theme.evening, scheme).colors,
      },
    ]),
])

test('текст на главной кнопке белый в любой теме', () => {
  for (const { colors } of all) expect(colors['accent-ink']).toBe('#FFFFFF')
})
test('Салон и Верхний зал при тёмной теме не темнеют ещё сильнее', () => {
  expect(themes.filter((theme) => theme.night === theme).map(({ id }) => id)).toEqual(['salon', 'hall'])
})
test('у тёмных районов на тропе свои цвета и при тёмной теме', () => {
  const same = themes.filter((theme) => theme.evening === theme).map(({ id }) => id)
  expect(same).toEqual(['salon', 'hall'])
})
describe.each(all)('тема $name', ({ colors }) => {
  test.each(TEXT_PAIRS)('%s читается на %s', (text, surface) => {
    expect(contrast(colors[text], colors[surface])).toBeGreaterThanOrEqual(READABLE)
  })
  test.each(['paper', 'paper2'] as const)('акцент виден на %s', (surface) => {
    expect(contrast(colors['accent-line'], colors[surface])).toBeGreaterThanOrEqual(VISIBLE)
  })
})
