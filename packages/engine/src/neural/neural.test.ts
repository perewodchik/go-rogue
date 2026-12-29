import { Board, sideOf } from '@tropa/go'
import { expect, test } from 'vitest'
import { seededRandom } from '../../../../tests/support/random.ts'
import { createInlineEngine, STYLES, think } from '../index.ts'

test('локальная сеть KataGo ходит законно на 9×9, 13×13 и 19×19 и повторяет ход с тем же зерном', async () => {
  for (const size of [9, 13, 19]) {
    const board = new Board(size)
    board.play({ color: 'B', point: 'dd' })
    board.play({ color: 'W', point: 'ff' })
    const run = (seed: number) =>
      think(
        board.grid,
        sideOf('B'),
        { komi: 6.5, style: STYLES.aoi, ms: 5000 },
        { random: seededRandom(seed), now: () => 0, slice: 1000, breathe: async () => {} },
      )
    const first = await run(42)
    const same = await run(42)
    expect(first).toEqual(same)
    const point = board.pointOf(first.move)
    expect(point).not.toBeNull()
    expect(board.refusal('B', point!)).toBeNull()
    expect(first.win).toBeGreaterThan(0.1)
    expect(first.win).toBeLessThan(0.9)
    expect(first.candidates.length).toBeGreaterThan(0)
  }
})

test('старший мастер с проверкой ответов на ход вперёд спасает камень из атари и уважает отмену', async () => {
  const board = Board.from({
    size: 9,
    black: ['ee', 'de'],
    white: ['ed', 'ef', 'fe', 'ce'],
  })
  const engine = createInlineEngine({ random: seededRandom(7) })
  const move = await engine.move({ board, color: 'B', komi: 6.5, style: STYLES.arata, ms: 5000 })
  // Два камня чёрных в dd/cd/df спасаются выходом из атари или снятием.
  expect(['dd', 'df']).toContain(move.point)
  expect(move.visits).toBeGreaterThan(1)

  const control = new AbortController()
  control.abort(new Error('прервано'))
  await expect(
    engine.move({ board, color: 'B', komi: 6.5, style: STYLES.arata, ms: 5000 }, control.signal),
  ).rejects.toThrow('прервано')
})
