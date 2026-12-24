import { expect, test } from 'vitest'
import { readGolden } from '../../../../../tests/support/golden.ts'
import { heightWithGate } from './page-height.ts'
import { districtOf, lay, type Sample } from './trail.samples.ts'

const samples = readGolden<Sample[]>('trail-ru').filter(({ id }) => districtOf(id).steps.length)
test.each(samples)('$id на ширине $width: под дорогой видна земля', (sample) => {
  const layout = lay(sample)
  expect(heightWithGate(layout)).toBeGreaterThan(layout.low + 40)
})
