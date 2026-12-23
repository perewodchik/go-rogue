import { Board } from '@tropa/go'
import { expect, test } from 'vitest'
import { seededRandom } from '../../../tests/support/random.ts'
import { STYLES, think } from './index.ts'

test.each([1400, 2400])('П-13 движок останавливается через %i мс, даже если не всё обдумал', async (ms) => {
  // Часы прибавляют по 5 мс каждый раз, когда на них смотрят.
  let time = 0
  const world = { random: seededRandom(1), now: () => (time += 5), slice: 1e9, breathe: async () => {} }
  const board = new Board(9)
  for (const point of ['ee', 'gc', 'cc', 'cg', 'gg'])
    board.play({ color: board.moves % 2 ? 'W' : 'B', point })
  const { move } = await think(
    board.grid,
    2,
    { komi: 6.5, style: { ...STYLES.fumi, visits: 1e9 }, ms },
    world,
  )
  expect(board.pointOf(move)).not.toBeNull()
  expect(time).toBeGreaterThanOrEqual(ms)
  expect(time).toBeLessThan(ms + 20)
})
