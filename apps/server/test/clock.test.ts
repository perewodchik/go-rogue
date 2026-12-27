import type { Color } from '@tropa/go'
import { expect, test } from 'vitest'
import type { Player } from '../src/accounts/player.ts'
import { checkClock, patience } from '../src/games/clock.ts'
import { act } from '../src/games/rules.ts'
import { createGame, startGame } from '../src/games/state.ts'

const seat = (who: string): Player => ({ who, name: who, face: 'hero-a' })

test('часы: добавка за ход, пауза на подсчёт, поражение по времени', () => {
  const terms = { n: 9, komi: 6.5, handicap: 0, color: 'B', clock: '10+5' } as const
  const game = createGame({ ...terms, id: 'test', host: seat('g1'), now: 0 })
  startGame(game, seat('g2'), 1000)
  const go = (color: Color, point: string | null, now: number) =>
    act(game, color, { type: point ? 'move' : 'pass', p: point, k: game.moves.length }, now)

  go('B', 'cc', 60e3)
  expect(game.run, 'первый ход бесплатный').toBe(null)
  go('W', 'gg', 120e3)
  expect(game.run).toBe('B')
  go('B', 'cg', 130e3)
  expect(game.left!.B).toBe(600e3 - 10e3 + 5e3)
  expect(game.run).toBe('W')
  go('W', null, 150e3)
  expect(game.left!.W).toBe(585e3)
  expect(checkClock(game, 150e3 + 595e3 + 400), 'дорогу прощаем').toBe(false)
  go('B', null, 160e3)
  expect(game).toMatchObject({ phase: 'score', run: null })
  act(game, 'W', { type: 'resume', k: game.moves.length }, 900e3)
  expect(game.run).toBe('W')
  expect(game.left!.W, 'пока считают, время не идёт').toBe(585e3)
  expect(checkClock(game, 900e3 + 586e3)).toBe(true)
  expect(game.result).toEqual({ winner: 'B', by: 'time' })
  expect(() => go('W', 'aa', 1e7)).toThrow(expect.objectContaining({ code: 'phase' }))
})

const DAY = 864e5
function daily(clock: 'day' | '10+5' = 'day') {
  const terms = { n: 9, komi: 6.5, counting: 'territory', handicap: 0, color: 'B', clock } as const
  const game = createGame({ ...terms, id: 'test', host: seat('g1'), now: 0 })
  startGame(game, seat('g2'), 1000)
  const go = (color: Color, type: string, now: number, more: object = {}) =>
    act(game, color, { type, k: game.moves.length, marks: game.marks, ...more } as never, now)
  return { game, go }
}

test('день на ход: каждому ходу свои сутки, кто пропал, тот проиграл', () => {
  const { game, go } = daily()
  expect(game.run, 'сутки идут с начала').toBe('B')
  go('B', 'move', 1000 + DAY / 2, { p: 'cc' })
  expect(game.left).toEqual({ B: DAY, W: DAY })
  go('W', 'move', DAY, { p: 'gg' })
  expect(patience(game, DAY + 1000)).toBe(DAY - 1000)
  expect(checkClock(game, 2 * DAY)).toBe(false)
  expect(checkClock(game, 2 * DAY + 1000)).toBe(true)
  expect(game.result).toEqual({ winner: 'W', by: 'time' })
})
test('не начали за сутки: партии не было', () => {
  for (const clock of ['day', '10+5'] as const) {
    const { game } = daily(clock)
    expect(checkClock(game, DAY)).toBe(false)
    expect(checkClock(game, DAY + 2000)).toBe(true)
    expect(game.result).toEqual({ winner: null, by: 'cancel' })
  }
})
test('ушли с подсчёта: через сутки считаем по отметкам, по японским правилам', () => {
  const { game, go } = daily()
  go('B', 'move', 2000, { p: 'ee' })
  go('W', 'pass', 3000)
  go('B', 'pass', 4000)
  expect(game.phase).toBe('score')
  go('B', 'agree', 5000)
  expect(checkClock(game, DAY)).toBe(false)
  expect(checkClock(game, DAY + 6000)).toBe(true)
  expect(game.result).toMatchObject({
    winner: 'B',
    by: 'score',
    diff: 73.5,
    count: { B: { land: 80, st: 0 } },
  })
})
