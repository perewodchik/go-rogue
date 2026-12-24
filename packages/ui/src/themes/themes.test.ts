import { describe, expect, test } from 'vitest'
import { contrast, READABLE, TEXT_PAIRS } from './contrast.ts'
import { themes } from './index.ts'

describe.each(themes)('тема $name', ({ colors }) => {
  test.each(TEXT_PAIRS)('%s читается на %s', (text, surface) => {
    expect(contrast(colors[text], colors[surface])).toBeGreaterThanOrEqual(READABLE)
  })
})
