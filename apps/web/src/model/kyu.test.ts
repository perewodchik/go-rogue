import { districts, people, route } from '@tropa/content'
import { expect, test } from 'vitest'
import { kyuByBoard, kyuGrounds, kyuOf, rivalKyu } from './kyu.ts'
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
const state = (games: SavedGame[], done = {}) => ({ done, games }) as unknown as Saved
const kyu = (games: SavedGame[]) => kyuOf(state(games))
const times = (n: number, one: SavedGame) => Array.from({ length: n }, () => one)
/** Пройдены все уроки до конца главы. */
const doneBy = (chapter: string) => {
  const last = districts.findIndex(({ id }) => id === chapter)
  const done = route.filter(({ district }) => districts.indexOf(district) <= last)
  return Object.fromEntries(done.map(({ id }) => [id, 1]))
}

test('одни уроки не дают силы больше 20 кю, сколько их ни пройди', () => {
  expect(kyu([])).toBe(30)
  const after = districts.map(({ id }) => kyuOf(state([], doneBy(id))))
  expect(after).toEqual([...after].sort((a, b) => b - a))
  expect(after[0]).toBeLessThan(30)
  expect(after.at(-1)).toBe(20)
})
test('сильнее 20 кю выводят только победы, а поражения честно опускают', () => {
  const all = doneBy('hall')
  const aoi = (won: boolean, n: number) => times(n, game('aoi', won, { n: 19 }))
  expect(kyuOf(state([...aoi(true, 8), ...aoi(false, 4)], all))).toBeLessThan(15)
  expect(kyuOf(state(aoi(false, 6), all))).toBeGreaterThanOrEqual(22)
})
test('видно, на чём держится оценка: партий нет, мало или хватает', () => {
  const by = (n: number) => kyuGrounds(state(times(n, game('fumi', true))))
  expect([by(0), by(1), by(4), by(5)]).toEqual(['lessons', 'few', 'few', 'games'])
})
test('победы над сильным поднимают, поражения от слабого нет', () => {
  expect(kyu(times(10, game('fumi', true)))).toBeLessThan(24)
  expect(kyu(times(10, game('mika', false)))).toBe(30)
  expect(kyu(times(10, game('fumi', true)))).toBeLessThan(kyu(times(3, game('fumi', true))))
})
test('поровну с соперником, значит и сила такая же', () => {
  const even = [...times(10, game('zheng', true)), ...times(10, game('zheng', false))]
  const mine = kyuOf(state(even, doneBy('market')))
  expect(Math.abs(mine - rivalKyu('zheng', 9)!)).toBeLessThanOrEqual(1)
})
test('та же победа на большой доске значит меньше: соперник там слабее', () => {
  const on = (n: number) => kyu(times(10, game('fumi', true, { n })))
  expect(on(13)).toBeGreaterThan(on(9))
  // Чжэн к большой доске готовился отдельно.
  for (const [who, { kyu }] of Object.entries(people))
    if (kyu && who !== 'zheng') expect(kyu[13]).toBeGreaterThanOrEqual(kyu[9]!)
})
test('по доскам отдельно, когда партий там хватает', () => {
  const games = [
    ...times(5, game('fumi', true)),
    ...times(5, game('kei', false, { n: 13 })),
    ...times(2, game('kei', true, { n: 19 })),
  ]
  const boards = kyuByBoard(state(games))
  expect(boards.map(({ size }) => size)).toEqual([9, 13])
  expect(boards[0]!.kyu).toBeLessThan(boards[1]!.kyu)
  expect(kyuByBoard(state([]))).toEqual([])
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
