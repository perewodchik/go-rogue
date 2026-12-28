import { expect, test } from 'vitest'
import { dimmed } from '../night.ts'

test('цвет стола ночью темнее', () => {
  expect(dimmed('#ffffff')).toBe('#616161')
  expect(dimmed('#000000')).toBe('#000000')
})
