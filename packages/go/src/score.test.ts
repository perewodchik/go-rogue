import { expect, test } from 'vitest'
import { readGolden } from '../../../tests/support/golden.ts'
import { Board, enclosedLand, replay, score, type Color, type Move } from './index.ts'

const games = readGolden<{ log: string }[]>('rules').map(({ log }) =>
  log
    .split(' ')
    .filter((entry) => !entry.endsWith('-1'))
    .map((entry): Move => {
      const [, color, point] = /^([BW])([a-s]{2})?/.exec(entry)!
      return { color: color as Color, point: point ?? null }
    }),
)
interface ScoreSample {
  size: number
  moves: number
  game: number
  dead: string[]
  count: Record<Color, object>
}

test('счёт сохранённых партий', () => {
  for (const { size, moves, game, dead, count } of readGolden<ScoreSample[]>('score')) {
    const board = replay({ size, black: [], white: [] }, games[game]!.slice(0, moves))
    const { B, W, territory } = score(board, dead, 6.5)
    expect({ B, W }).toEqual(count)
    expect(territory.B.length).toBe(B.land)
  }
})

test('территория диаграмм', () => {
  const samples =
    readGolden<{ n: number; b: string[]; w: string[]; land: Record<Color, string[]> }[]>('lands')
  for (const { n, b, w, land } of samples)
    expect(enclosedLand(Board.from({ size: n, black: b, white: w }))).toEqual(land)
})

test('по японским правилам считаются пленники: снятые и мёртвые', () => {
  const board = Board.from({ size: 9, black: ['ab', 'ba', 'ee'], white: [] })
  board.play({ color: 'W', point: 'ii' })
  const { B, W } = score(board, ['ii'], 6.5, 'territory')
  expect(B).toEqual({ land: 78, st: 1, komi: 0, all: 79 })
  expect(W).toEqual({ land: 0, st: 0, komi: 6.5, all: 6.5 })
  expect(score(board, ['ii'], 6.5).B.all).toBe(81)
})
