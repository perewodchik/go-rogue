import { expect, test } from 'vitest'
import { settle, type Terms, usualKomi } from './choice.ts'

const terms: Terms = { size: 19, color: '?', counting: 'territory', handicap: 0 }

test('коми зависит от правил и форы', () => {
  expect(usualKomi(terms)).toBe(6.5)
  expect(usualKomi({ ...terms, counting: 'area' })).toBe(7.5)
  expect(usualKomi({ ...terms, counting: 'area', handicap: 3 })).toBe(0.5)
})
test('с форой жребия нет, а на 9×9 она не больше пяти', () => {
  expect(settle(terms).color).toBe('?')
  expect(settle({ ...terms, handicap: 2 }).color).toBe('B')
  expect(settle({ ...terms, size: 9, handicap: 9 }).handicap).toBe(5)
})
