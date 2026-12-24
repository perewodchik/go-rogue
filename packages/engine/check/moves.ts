import { Board, sideOf, type Color } from '@tropa/go'
import { describe, expect, test } from 'vitest'
import { readGolden } from '../../../tests/support/golden.ts'
import { seededRandom } from '../../../tests/support/random.ts'
import { think, type Style } from '../src/index.ts'

type Early = 'mika' | 'goro' | 'toma' | 'fumi' | 'nao'

interface Sample {
  size: number
  style: Early
  seed: number
  color: Color
  log: string
  move: string | null
  win: number
  list: [string, number, number][]
}
/** Соперники прототипа. Сейчас числа другие, но сам перебор при тех же числах обязан ходить так же. */
const explore = 0.28
const OLD: Record<Early, Style> = {
  mika: { visits: 60, atari: 4, cut: 1, solid: 0, slack: 0.5, explore },
  goro: { visits: 420, atari: 0, cut: 0, solid: 2, slack: 0.12, explore },
  toma: { visits: 700, atari: 1, cut: 4, solid: -1, slack: 0.1, explore },
  fumi: { visits: 2200, atari: 0.5, cut: 1, solid: 0.5, slack: 0, explore },
  nao: { visits: 420, atari: 0.6, cut: 0.8, solid: 0.5, slack: 0.1, explore },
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
        const terms = { komi: sample.size === 9 ? 0.5 : 6.5, style: OLD[sample.style], ms: 1e9 }
        const thought = await think(board.grid, sideOf(sample.color), terms, world)
        expect(board.pointOf(thought.move)).toBe(sample.move)
        expect(thought.win).toBe(sample.win)
        expect(thought.candidates.map((item) => [board.pointOf(item.move), item.visits, item.win])).toEqual(
          sample.list,
        )
      },
    )
  })
