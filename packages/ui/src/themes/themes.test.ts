import { describe, expect, test } from 'vitest'
import { contrast, READABLE, TEXT_PAIRS } from './contrast.ts'
import { themes } from './index.ts'

const all = themes.flatMap((theme) => [
  { name: theme.name, colors: theme.colors },
  { name: `${theme.name}, ночь`, colors: theme.night.colors },
])

describe.each(all)('тема $name', ({ colors }) => {
  test.each(TEXT_PAIRS)('%s читается на %s', (text, surface) => {
    expect(contrast(colors[text], colors[surface])).toBeGreaterThanOrEqual(READABLE)
  })
})
