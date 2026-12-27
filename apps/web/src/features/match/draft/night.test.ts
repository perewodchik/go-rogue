import { expect, test } from 'vitest'
import { contrast, READABLE, TEXT_PAIRS } from '@tropa/ui/catalog'
import { NIGHT } from '../../../table/index.ts'
import { dimmed } from './night.ts'

test.each(TEXT_PAIRS)('ночью %s читается на %s', (text, surface) => {
  expect(contrast(NIGHT[text as keyof typeof NIGHT], NIGHT[surface as keyof typeof NIGHT])).toBeGreaterThan(
    READABLE,
  )
})
test('цвет стола ночью темнее, имя из темы заменяется ночным', () => {
  expect(dimmed('#ffffff')).toBe('#616161')
  expect(dimmed('ground2')).toBe(NIGHT.ground2)
})
