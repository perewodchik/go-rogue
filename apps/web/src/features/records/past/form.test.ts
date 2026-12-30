import { expect, test } from 'vitest'
import { formOf, meetings } from './form.ts'
import type { PastGame } from './past-game.ts'

const game = (winner: 'B' | 'W' | null, n = 9, foe = 'foe'): PastGame => ({
  id: '1',
  n,
  komi: 7.5,
  players: { B: { name: 'Me', rank: 25 }, W: { name: foe, rank: 30 } },
  result: '',
  winner,
  at: 0,
  count: 100,
})

test('счёт, серия и доски по последним партиям', () => {
  const games = [game('B'), game('B', 19), game(null), game('W'), game('B', 19)]
  expect(formOf(games, 'me')).toEqual({
    ...{ won: 3, lost: 1, streak: 2, rank: 25 },
    last: [true, true, false, true],
    boards: [
      { n: 9, won: 1, lost: 1 },
      { n: 19, won: 2, lost: 0 },
    ],
  })
})
test('смотрит только на двадцать партий, а без исходов молчит', () => {
  expect(formOf([...Array.from({ length: 20 }, () => game('W')), game('B')], 'Me')).toMatchObject({
    ...{ won: 0, lost: 20, streak: 20 },
  })
  expect(formOf([game(null)], 'Me')).toBeNull()
  expect(formOf([], 'Me')).toBeNull()
})
test('счёт встреч считает только этого соперника', () => {
  expect(meetings([game('B', 9, 'Лис'), game('W', 9, 'лис'), game('B')], 'Me', 'ЛИС')).toEqual({
    ...{ won: 1, lost: 1 },
  })
})
