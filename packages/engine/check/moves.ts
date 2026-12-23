import { Board, sideOf, type Color } from '@tropa/go'
import { describe, expect, test } from 'vitest'
import { readGolden } from '../../../tests/support/golden.ts'
import { seededRandom } from '../../../tests/support/random.ts'
import { STYLES, think, type StyleId } from '../src/index.ts'

interface Sample {
  size: number
  style: StyleId
  seed: number
  color: Color
  log: string
  move: string | null
  win: number
  list: [string, number, number][]
}
/** Доски проверяются в разных файлах, чтобы Vitest считал их одновременно. */
export const checkMoves = (size: number) =>
  describe('П-1 движок ходит как прототип: то же начало случайных чисел, тот же ход', () => {
    test.each(readGolden<Sample[]>(`engine-moves-${size}`))(
      '$style, доска $size, начало $seed',
      async (sample) => {
        const board = new Board(sample.size)
        for (const move of sample.log.split(' ').filter(Boolean))
          board.play({ color: move[0] as Color, point: move.slice(1) })
        const world = { random: seededRandom(sample.seed), now: () => 0, slice: 7, breathe: async () => {} }
        const terms = { komi: sample.size === 9 ? 0.5 : 6.5, style: STYLES[sample.style], ms: 1e9 }
        const thought = await think(board.grid, sideOf(sample.color), terms, world)
        expect(board.pointOf(thought.move)).toBe(sample.move)
        expect(thought.win).toBe(sample.win)
        expect(thought.candidates.map((item) => [board.pointOf(item.move), item.visits, item.win])).toEqual(
          sample.list,
        )
      },
    )
  })
