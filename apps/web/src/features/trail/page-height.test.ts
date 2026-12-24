import { expect, test } from 'vitest'
import { readGolden } from '../../../../../tests/support/golden.ts'
import { heightWithGate } from './page-height.ts'
import { districtOf, lay, type Sample } from './trail.samples.ts'

/** Самая высокая карточка: с портретом и пояснением в четыре строки. */
const TICKET = 290

const samples = readGolden<Sample[]>('trail-ru').filter(({ id }) => districtOf(id).steps.length)
// В прототипе карточка вставала сбоку от ворот, теперь она всегда под ними, замечание 7.
test.each(samples)('$id на ширине $width: под дорогой есть место для карточки', (sample) => {
  const layout = lay(sample)
  expect(heightWithGate(layout)).toBeGreaterThanOrEqual(layout.low + 14 + TICKET)
})
