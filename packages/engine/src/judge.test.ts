import { Board, type Color } from '@tropa/go'
import { expect, test } from 'vitest'
import { readGolden } from '../../../tests/support/golden.ts'
import { seededRandom } from '../../../tests/support/random.ts'
import { createInlineEngine, type Settled } from './index.ts'

interface Sample {
  size: number
  seed: number
  color: Color
  log: string
  settle: Settled
  ownership: number[]
  calm: boolean
}
const samples = [9, 13].flatMap((size) => readGolden<Sample[]>(`engine-states-${size}`))

test.each(samples)(
  'мёртвые, счёт и спокойствие на сохранённых досках: доска $size, $seed',
  async (sample) => {
    const board = new Board(sample.size)
    for (const move of sample.log.split(' ').filter(Boolean))
      board.play({ color: move[0] as Color, point: move.slice(1) })
    const engine = createInlineEngine({ random: seededRandom(sample.seed) })
    expect(await engine.settle(board, sample.color, 120)).toEqual(sample.settle)
    const owner = await engine.ownership(board, sample.color, 40)
    expect(Array.from(owner, (share) => Math.round(share * 40) + 0)).toEqual(sample.ownership)
    expect(await engine.calm(board, 60)).toBe(sample.calm)
  },
)
