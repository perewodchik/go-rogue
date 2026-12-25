import type { Move } from '@tropa/go'
import { beforeEach, expect, test, vi } from 'vitest'
import { gameTeller } from './tell-game.ts'

const told = vi.hoisted(() => vi.fn())
vi.mock('../platform/index.ts', () => ({ note: told }))
beforeEach(() => told.mockClear())

const terms = { kind: 'friend', who: 'Света', size: 9, me: 'B', komi: 5.5, handicap: 0 } as const
const moves: Move[] = [
  { color: 'B', point: 'ee' },
  { color: 'W', point: 'cc' },
  { color: 'B', point: null },
]
const names = () => told.mock.calls.map(([name]) => name as string)

test('партия с человеком: начало, ход соперника, свой пас и уход', () => {
  const desk = new AbortController()
  const tell = gameTeller(desk.signal)
  for (const count of [0, 1, 1, 2, 3]) tell({ ...terms, moves: moves.slice(0, count), isOver: false })
  expect(names()).toEqual(['match', 'reply', 'pass'])
  expect(told).toHaveBeenCalledWith('reply', { point: 'cc', color: 'W' })
  desk.abort()
  expect(told).toHaveBeenLastCalledWith('leave', { who: 'Света', count: 3 })
})

test('законченную партию открыли посмотреть: записывать нечего', () => {
  const desk = new AbortController()
  gameTeller(desk.signal)({ ...terms, moves, isOver: true })
  desk.abort()
  expect(names()).toEqual([])
})

test('доиграли: ухода нет', () => {
  const desk = new AbortController()
  const tell = gameTeller(desk.signal)
  tell({ ...terms, moves, isOver: false })
  tell({ ...terms, moves, isOver: true })
  desk.abort()
  expect(names()).toEqual(['match'])
})
