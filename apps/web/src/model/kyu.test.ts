import { expect, test } from 'vitest'
import { kyuOf } from './kyu.ts'
import type { Saved, SavedGame } from './saved/types.ts'

const log = Array.from({ length: 40 }, () => ['B', 'cc'])
const game = (foe: string, won: boolean, more: object = {}) =>
  ({
    id: foe,
    kind: 'bot',
    foe,
    won,
    sum: '',
    n: 9,
    rec: { setup: { b: [], w: [] }, log },
    ...more,
  }) as unknown as SavedGame
const kyu = (games: SavedGame[]) => kyuOf({ done: {}, games } as unknown as Saved)
const times = (n: number, one: SavedGame) => Array.from({ length: n }, () => one)

test('без партий сила считается по урокам', () => expect(kyu([])).toBe(30))
test('победы над сильным поднимают, поражения от слабого нет', () => {
  expect(kyu(times(10, game('fumi', true)))).toBeLessThan(24)
  expect(kyu(times(10, game('mika', false)))).toBe(30)
  expect(kyu(times(10, game('fumi', true)))).toBeLessThan(kyu(times(3, game('fumi', true))))
})
test('фора, готовая позиция, короткая партия и партия с человеком силу не меняют', () => {
  const setup = { b: ['cc'], w: [] }
  const odd = [
    game('fumi', true, { rec: { setup, log } }),
    game('fumi', true, { rec: { setup: { b: [], w: [] }, log: log.slice(5, 9) } }),
    game('fumi', true, { kind: 'friend' }),
    game('nao', true),
    game('fumi', true, { won: null }),
  ]
  expect(kyu(odd.flatMap((one) => times(10, one)))).toBe(30)
})
