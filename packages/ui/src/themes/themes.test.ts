import { describe, expect, test } from 'vitest'
import { contrast } from './contrast.ts'
import { type ThemeColors, themes } from './index.ts'

/** Текст и поверхности, на которых он бывает. */
const PAIRS: [text: keyof ThemeColors, surface: keyof ThemeColors][] = [
  ['ink', 'paper'],
  ['ink', 'paper2'],
  ['ink', 'ground'],
  ['soft', 'paper'],
  ['soft', 'paper2'],
  ['soft', 'ground'],
  ['cloth-ink', 'cloth'],
  ['accent-ink', 'accent'],
]

describe.each(themes)('тема $name', ({ colors }) => {
  test.each(PAIRS)('%s читается на %s', (text, surface) => {
    expect(contrast(colors[text], colors[surface])).toBeGreaterThanOrEqual(4.5)
  })
})
