import { createInlineEngine } from '@tropa/engine'
import type { Color } from '@tropa/go'
import type { GameRecord } from '@tropa/protocol'
import { expect, test } from 'vitest'
import { readGolden } from '../../../../../../tests/support/golden.ts'
import { seededRandom } from '../../../../../../tests/support/random.ts'
import { type Cases, spotCases } from './spot.ts'

interface Sample {
  game: { id: string; n: number; rec: GameRecord }
  cases: Cases
}

test.each(readGolden<Sample[]>('skill-cases'))('случаи в партии $game.id как в прототипе', async (sample) => {
  const { n, rec } = sample.game
  const engine = createInlineEngine({ random: seededRandom(3) })
  const request = { size: n, me: rec.me as Color, record: rec }
  expect(await spotCases(request, engine, () => Promise.resolve())).toEqual(sample.cases)
})
