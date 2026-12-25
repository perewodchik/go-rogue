import { expect, test } from 'vitest'
import { heightWithGate } from './page-height.ts'
import { lay, named } from './trail.samples.ts'

test.each(named)('%s: под дорогой видна земля', (_, sample) => {
  const layout = lay(sample)
  expect(heightWithGate(layout)).toBeGreaterThan(layout.low + 40)
})
