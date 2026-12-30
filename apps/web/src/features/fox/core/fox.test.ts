import type { FoxClock, FoxGame, FoxPastGame, FoxResult } from '@tropa/protocol'
import { expect, test } from 'vitest'
import { phraseText, type SavedGame } from '../../../model/index.ts'
import { timeLeft } from './clock.ts'
import { foeScore, metBefore } from './foe.ts'
import { hallFor } from './halls.ts'
import { toReplay } from './record.ts'
import { gradeText, hallName, hallTime, resultWords } from './words.ts'

const hall = (id: number, n: number, main: number, periods = 3, byo = 30) => ({
  id,
  n,
  main,
  periods,
  byo,
  people: null,
})

test('сила: кю, даны и профессионалы', () => {
  expect([0, 17, 18, 26, 27, 35, 100, 108, 36, -1, null].map(gradeText)).toEqual([
    '18 кю',
    '1 кю',
    '1 дан',
    '9 дан',
    '1 дан про',
    '9 дан про',
    '1 дан про',
    '9 дан про',
    '',
    '',
    '',
  ])
})

test('зал словами и такой же темп на другой доске', () => {
  expect(hallTime(hall(1, 19, 300))).toBe('5 мин, потом 3 × 30 с')
  expect(hallTime(hall(1, 19, 90, 0, 0))).toBe('90 с')
  expect(hallTime(hall(1, 19, 0))).toBe('3 × 30 с')
  expect([60, 300, 1200].map((main) => hallName(hall(1, 19, main)))).toEqual(['Быстрая', 'Обычная', 'Долгая'])
  const halls = [hall(1, 9, 60), hall(2, 19, 60), hall(3, 19, 300), hall(4, 19, 1200)]
  expect(hallFor(halls, 19, hall(9, 13, 900))?.id).toBe(4)
  expect(hallFor(halls, 19, halls[0]!)?.id).toBe(2)
})

test('часы: основное время, периоды, остановка', () => {
  const clock = (main: number, byo: number, more: Partial<FoxClock> = {}): FoxClock => ({
    B: { main, periods: 3, byo },
    W: { main: 40, periods: 3, byo: 20 },
    per: 20,
    run: 'B',
    since: 1000,
    stop: null,
    ...more,
  })
  const at = (seconds: number) => 1000 + seconds * 1000
  expect(timeLeft(clock(60, 20), 'B', at(10))).toEqual({
    seconds: 50,
    note: 'и 3 × 20 с',
    brief: '3×20',
    isRunning: true,
  })
  expect(timeLeft(clock(60, 20), 'W', at(10))).toMatchObject({ seconds: 40, isRunning: false })
  // Основное время вышло 5 секунд назад: идёт первый период из трёх.
  expect(timeLeft(clock(60, 20), 'B', at(65))).toMatchObject({ seconds: 15, note: 'ещё 3 периода' })
  // От периода оставалось 8 секунд, он сгорел.
  expect(timeLeft(clock(0, 8), 'B', at(10))).toMatchObject({ seconds: 18, note: 'ещё 2 периода' })
  expect(timeLeft(clock(0, 20), 'B', at(45))).toMatchObject({ seconds: 15, note: 'последний период' })
  expect(timeLeft(clock(0, 20), 'B', at(500))).toMatchObject({ seconds: 0, note: 'последний период' })
  expect(timeLeft(clock(60, 20, { stop: at(10) }), 'B', at(99))).toMatchObject({
    seconds: 50,
    isRunning: false,
  })
})

const game = (result: FoxResult): FoxGame => ({
  id: '1',
  n: 9,
  komi: 7.5,
  handicap: 0,
  setup: { b: [], w: [] },
  moves: [
    { c: 'B', p: 'cc' },
    { c: 'W', p: null },
  ],
  turn: 'B',
  me: 'B',
  players: { B: { name: '小狐', grade: 20, bot: false }, W: { name: 'foe', grade: 27, bot: false } },
  clock: {} as FoxClock,
  phase: 'end',
  busy: null,
  count: null,
  plea: null,
  ask: null,
  away: null,
  paused: false,
  valid: 11,
  result,
  started: 0,
  ended: 1,
})

test('итог словами', () => {
  const text = (result: FoxResult) => phraseText(resultWords(game(result)))
  expect(text({ winner: 'B', by: 'score', diff: 16.5 })).toBe('Чёрные выиграли, разница 16,5')
  expect(text({ winner: null, by: 'score', diff: 0 })).toBe('Ничья')
  expect(text({ winner: 'B', by: 'resign', diff: null })).toBe('foe сдаётся')
  expect(text({ winner: 'W', by: 'time', diff: null })).toBe('Белые выиграли по времени')
  expect(text({ winner: 'W', by: 'away', diff: null })).toBe('Белые выиграли')
  expect(text({ winner: null, by: 'other', diff: null })).toBe('Партия окончена')
  expect(text({ winner: null, by: 'void', diff: null })).toBe('Партия не засчитана')
})

test('запись партии листается с силой игроков', () => {
  const replay = toReplay(game({ winner: 'B', by: 'resign', diff: null }))
  expect(replay).toMatchObject({ komi: 7.5, me: 'B', setup: { size: 9 } })
  expect(replay.moves).toEqual([
    { color: 'B', point: 'cc' },
    { color: 'W', point: null },
  ])
  expect(replay.players.B.rank).toBe(32)
  expect(phraseText(replay.players.W.rank as object as { t: string })).toBe('1 дан про')
})

test('соперник: прежние встречи без нынешней партии и его последние партии', () => {
  const past = (id: string, who: string, won: boolean | null) =>
    ({ kind: 'fox', id, who, won, n: 9, at: 0 }) as unknown as SavedGame
  const games = [past('fox-2', 'лис', true), past('fox-1', 'лис', false), past('fox-0', 'кот', true)]
  expect(metBefore([...games, past('fox-3', 'лис', null)], 'лис', '2')).toEqual({ won: 0, lost: 1 })
  const web = (winner: 'B' | 'W' | null) =>
    ({ result: { winner }, players: { B: { name: 'лис' }, W: { name: 'кот' } } }) as unknown as FoxPastGame
  expect(foeScore([web('B'), web(null), web('W'), web('B')], 'лис')).toEqual({ won: 2, lost: 1 })
  expect(foeScore([], 'лис')).toBeNull()
})
