import { expect, test } from 'vitest'
import { readGolden } from '../../../../../tests/support/golden.ts'
import { TICKET } from './layout/tail.ts'
import { heightWithGate } from './page-height.ts'
import { districtOf, lay, type Sample } from './trail.samples.ts'

const samples = readGolden<Sample[]>('trail-ru').filter(({ id }) => districtOf(id).steps.length)
test.each(samples)('$id на ширине $width: под дорогой есть место для карточки', (sample) => {
  const { low, ticket, ...layout } = lay(sample)
  const bottom = ticket.isBeside ? ticket.y + TICKET / 2 : ticket.y + TICKET
  expect(heightWithGate({ ...layout, low, ticket })).toBeGreaterThanOrEqual(Math.max(bottom, low))
})
