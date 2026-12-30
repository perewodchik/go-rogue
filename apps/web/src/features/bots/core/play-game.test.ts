import { createInlineEngine, type Engine, STYLES } from '@tropa/engine'
import type { Move, Point } from '@tropa/go'
import { expect, test } from 'vitest'
import { boardAfter, packMoves, unpackMoves } from './moves.ts'
import { playGame } from './play-game.ts'

const styles = { B: STYLES.mika, W: STYLES.mika }
const never = new AbortController().signal

test('запись хранит ходы и пасы', () => {
  const moves: Move[] = [
    { color: 'B', point: 'cc' },
    { color: 'W', point: null },
    { color: 'B', point: 'gg' },
  ]
  expect(unpackMoves(packMoves(moves))).toEqual(moves)
  expect(boardAfter(moves, 9, 1).stones()).toEqual({ black: ['cc'], white: [] })
})

/** Чёрные ставят стену посередине, белые пасуют. */
function fakeEngine(win: (moves: number) => number): Engine {
  const real = createInlineEngine()
  return {
    ...real,
    async move({ board, color }) {
      const free = board.points().filter((point) => board.refusal(color, point) === null)
      const point: Point | null = color === 'B' && board.moves < 60 ? free[0]! : null
      return { point, win: win(board.moves), visits: 1, candidates: [] }
    },
  }
}

test('безнадёжную партию прекращают, но не раньше 37-го хода', async () => {
  const seen: number[] = []
  const outcome = await playGame({
    size: 9,
    engine: fakeEngine((moves) => (moves % 2 ? 0.01 : 0.99)),
    styles,
    signal: never,
    onMove: async ({ moves, chance }) => void seen.push(moves.length, chance),
  })
  expect(outcome).toMatchObject({ winner: 'B', margin: null })
  expect(outcome.moves).toHaveLength(37)
  expect(seen.slice(0, 4)).toEqual([1, 0.99, 2, 0.99])
})

test('настоящие боты доигрывают, запись воспроизводится', async () => {
  const outcome = await playGame({
    size: 9,
    engine: createInlineEngine(),
    styles,
    signal: never,
    onMove: async () => {},
  })
  const board = boardAfter(unpackMoves(packMoves(outcome.moves)), 9)
  expect(board.moves).toBe(outcome.moves.length)
  expect(outcome.moves.length).toBeGreaterThan(30)
})

test('ушли с вкладки: партия прерывается', async () => {
  const control = new AbortController()
  const game = playGame({
    size: 9,
    engine: createInlineEngine(),
    styles,
    signal: control.signal,
    onMove: async ({ moves }) => {
      if (moves.length === 3) control.abort(new Error('ушли'))
    },
  })
  await expect(game).rejects.toThrow('ушли')
})
