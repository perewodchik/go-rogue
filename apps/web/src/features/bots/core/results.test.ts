import type { PersonId } from '@tropa/content'
import { Board, type Color } from '@tropa/go'
import { expect, test } from 'vitest'
import { chance, matchups } from './chance.ts'
import { liveGames } from './live.ts'
import { type BotGame, relevant, trimmed } from './ledger.ts'
import { loadMeasured, readMeasured } from './measured.ts'
import { SIZES, unpackMoves } from './moves.ts'
import { rate } from './rating.ts'
import { everyPair, schedule } from './schedule.ts'
import { checkOrder, duel, luck, verdictOf } from './score.ts'

const A: PersonId = 'mika'
const B: PersonId = 'goro'
const C: PersonId = 'toma'
let at = 0
const game = (black: PersonId, white: PersonId, winner: Color): BotGame => ({
  at: ++at,
  size: 9,
  black,
  white,
  winner,
  margin: null,
  count: 2,
  moves: 'aabb',
})
/** Серия: один взял wins из all, цвета чередуются. */
const series = (one: PersonId, two: PersonId, wins: number, all: number): BotGame[] =>
  Array.from({ length: all }, (_, i) => {
    const won = i < wins
    return i % 2 ? game(one, two, won ? 'B' : 'W') : game(two, one, won ? 'W' : 'B')
  })

test('круг: каждая пара играет поровну, цвета чередуются', () => {
  const plan = schedule(everyPair([A, B, C]), 4)
  expect(plan).toHaveLength(12)
  for (const [one, two] of everyPair([A, B, C])) {
    expect(plan.filter(({ black, white }) => black === one && white === two)).toHaveLength(2)
    expect(plan.filter(({ black, white }) => black === two && white === one)).toHaveLength(2)
  }
  const firstRound = plan.slice(0, 3).map(({ black, white }) => [black, white].sort().join())
  expect(new Set(firstRound).size).toBe(3)
})

test('новый запуск продолжает чередование с прошлого', () => {
  const [first] = schedule([[A, B]], 1)
  const [next] = schedule([[A, B]], 1, [first!])
  expect(next).toEqual({ black: first!.white, white: first!.black })
})

test('счёт встреч не зависит от цвета', () => {
  const games = [...series(A, B, 3, 5), ...series(A, C, 1, 4)]
  expect(duel(games, A, B)).toEqual({ wins: 3, games: 5 })
  expect(duel(games, B, A)).toEqual({ wins: 2, games: 5 })
})

test('везение: точные вероятности, длинная серия не ломает счёт', () => {
  expect(luck({ wins: 3, games: 3 })).toBeCloseTo(1 / 8)
  expect(luck({ wins: 0, games: 7 })).toBeCloseTo(1)
  expect(luck({ wins: 1500, games: 3000 })).toBeCloseTo(0.507, 2)
})

test.each([
  [0, 0, 'none'],
  [3, 3, 'few'],
  [5, 5, 'few'],
  [6, 6, 'right'],
  [14, 18, 'right'],
  [11, 18, 'few'],
  [4, 18, 'wrong'],
  [26, 50, 'close'],
])('вывод по счёту %i из %i: %s', (wins, games, verdict) => expect(verdictOf({ wins, games })).toBe(verdict))

test('порядок проверяется у соседей, победы считаются у дальнего', () => {
  const games = [...series(B, A, 9, 10), ...series(C, B, 1, 10), ...series(C, A, 10, 10)]
  expect(checkOrder([A, B, C], games)).toEqual([
    { lower: A, upper: B, wins: 9, games: 10, verdict: 'right' },
    { lower: B, upper: C, wins: 1, games: 10, verdict: 'wrong' },
  ])
})

test('Эло двоих совпадает с формулой', () => {
  const [weak, strong] = rate([A, B], series(B, A, 150, 200))
  expect(strong!.elo - weak!.elo).toBeGreaterThan(185)
  expect(strong!.elo - weak!.elo).toBeLessThan(195)
  expect(strong!.elo + weak!.elo).toBeCloseTo(0)
  // Погрешность разности вдвое больше: 1,96 · 400/ln10 / √(200 · 0,75 · 0,25) ≈ 56.
  expect(strong!.error * 2).toBeGreaterThan(50)
  expect(strong!.error * 2).toBeLessThan(60)
})

test('сто процентов побед дают конечный рейтинг, а партии сужают погрешность', () => {
  const short = rate([A, B], series(B, A, 4, 4))
  const long = rate([A, B, C], [...series(B, A, 60, 60), ...series(C, B, 60, 60)])
  for (const { elo, error } of [...short, ...long]) {
    expect(Number.isFinite(elo)).toBe(true)
    expect(Number.isFinite(error)).toBe(true)
  }
  expect(long.map(({ id }) => id)).toEqual([A, B, C])
  expect(long[0]!.elo).toBeLessThan(long[1]!.elo)
  expect(long[1]!.elo).toBeLessThan(long[2]!.elo)
  const even = (count: number) => rate([A, B], series(A, B, count / 2, count))[0]!.error
  expect(even(100)).toBeLessThan(even(10) / 2)
})

test('в рейтинг попадают только те, кто играл и есть в списке', () => {
  expect(rate([A, B], [])).toEqual([])
  const games = [...series(A, B, 1, 2), ...series('nao', A, 5, 5)]
  expect(rate([A, B, C], games).map(({ id, games }) => [id, games])).toEqual([
    [A, 2],
    [B, 2],
  ])
})

test('бота настроили иначе: его партии отброшены, остальные целы', () => {
  const games = [game(A, B, 'B'), game(B, C, 'W'), game(A, C, 'B')]
  const prints = { [A]: 'a1', [B]: 'b1', [C]: 'c1' }
  const now: Record<string, string> = { [A]: 'a1', [B]: 'b2', [C]: 'c1' }
  expect(relevant({ prints, games }, (id) => now[id])).toEqual([games[2]])
  expect(relevant({ prints: {}, games }, () => undefined)).toEqual([])
})

test('старые партии теряют ходы, но не итог', () => {
  const games = trimmed(series(A, B, 40, 70))
  expect(games).toHaveLength(70)
  expect(games.filter(({ moves }) => moves)).toHaveLength(60)
  expect(games[0]).toMatchObject({ moves: '', winner: 'W', count: 2 })
})

test('запись хранят по доскам: партии на 9×9 не вытесняют партии на 19×19', () => {
  const large = series(A, B, 2, 4).map((game) => ({ ...game, size: 19 }))
  const games = trimmed([...large, ...series(A, B, 40, 70)])
  expect(games.filter(({ size, moves }) => size === 19 && moves)).toHaveLength(4)
  expect(games.filter(({ size, moves }) => size === 9 && moves)).toHaveLength(60)
})

test('замер с ботами OGS: у кого сменилась сила, тот выпадает вместе с партиями', () => {
  const strength = { rank: 10, low: 8, high: 12 }
  const anchor = { ogs: 1, rank: 12, deviation: 60 }
  const file = {
    date: '2026-12-29',
    anchors: { ogs15k: anchor, ogs10k: anchor, ogs5k: anchor, gnugo: anchor },
    rivals: [],
    strengths: { [A]: strength, [B]: strength, gnugo: strength },
    prints: { [A]: 'a1', [B]: 'b1' },
    games: [
      [A, 'gnugo', 'W', null, 'aabb'],
      ['gnugo', B, 'W', 3.5, 'aabbtt'],
    ] as [PersonId | 'gnugo', PersonId | 'gnugo', Color, number | null, string][],
  }
  const now: Record<string, string> = { [A]: 'a1', [B]: 'b2' }
  const { games, strengths } = readMeasured(file, 13, (id) => now[id])
  expect(games).toEqual([
    { at: -1, size: 13, black: A, white: 'gnugo', winner: 'W', margin: null, count: 2, moves: 'aabb' },
  ])
  expect(Object.keys(strengths).sort()).toEqual(['gnugo', A].sort())
})

test.each(SIZES)('замер на доске %i: записи играются от начала до конца', async (size) => {
  const measured = await loadMeasured(size)
  // Доску, где партий мало, команда замера не выкладывает.
  if (size === 9) expect(measured!.games.length).toBeGreaterThan(0)
  for (const { moves, count } of measured?.games ?? []) {
    const board = new Board(size)
    for (const move of unpackMoves(moves)) expect(board.play(move).ok).toBe(true)
    expect(board.moves).toBe(count)
  }
})

test('ожидание по рейтингу: равные пополам, сильный выигрывает, незнание тянет к половине', () => {
  const at = (rank: number, deviation = 0) => ({ rank, deviation })
  expect(chance(at(20), at(20))).toBeCloseTo(0.5)
  expect(chance(at(20), at(12)) + chance(at(12), at(20))).toBeCloseTo(1)
  // 400 очков рейтинга это десять побед на одно поражение.
  const above = Math.log((525 + 400) / 525) * 23.15
  expect(chance(at(above), at(0))).toBeCloseTo(10 / 11)
  expect(chance(at(20, 300), at(12))).toBeLessThan(chance(at(20), at(12)))
})

test('кого обыгрывает: где играли, там счёт, где нет, там расчёт, сильные первыми', async () => {
  const measured = (await loadMeasured(9))!
  const pairs = matchups('kei', measured)
  expect(pairs.map(({ rank }) => rank)).toEqual(pairs.map(({ rank }) => rank).toSorted((a, b) => b - a))
  const gnugo = pairs.find(({ name }) => name === 'GnuGo')!
  expect(gnugo.played).toEqual(duel(measured.games, 'kei', 'gnugo'))
  expect(pairs.find(({ name }) => name === 'Amaranthus')).toMatchObject({ outcome: 'wins' })
  expect(pairs.find(({ name }) => name === 'Amaranthus')).not.toHaveProperty('played')
  expect(matchups('sora' as PersonId, measured)).toEqual([])
  // Партий с эталоном мало: он не пропадает, а считается по рейтингу.
  const few = matchups('kei', { ...measured, games: [] })
  expect(few).toHaveLength(pairs.length)
  expect(few.find(({ name }) => name === 'GnuGo')).not.toHaveProperty('played')
})

test('партии на OGS привязаны к ботам, которые есть в списке', async () => {
  const measured = (await loadMeasured(9))!
  for (const { bot, rival } of liveGames)
    expect(matchups(bot, measured).map(({ name }) => name)).toContain(rival)
})
