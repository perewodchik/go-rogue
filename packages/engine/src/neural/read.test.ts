import { Board, type Color } from '@tropa/go'
import { expect, test } from 'vitest'
import { seededRandom } from '../../../../tests/support/random.ts'
import { createInlineEngine } from '../index.ts'

const engine = createInlineEngine({ random: seededRandom(3) })
const ROWS = 'abcdefghi'
/** Доска 9×9 поделена стенками: слева четыре столбца чёрных, справа четыре белых. */
const divided = (extra: { black?: string[]; white?: string[] } = {}) =>
  Board.from({
    size: 9,
    black: [...[...ROWS].map((y) => `d${y}`), ...(extra.black ?? [])],
    white: [...[...ROWS].map((y) => `f${y}`), ...(extra.white ?? [])],
  })

test('поделённая доска: земля у своих хозяев, белые впереди на коми, кто бы ни ходил', async () => {
  const board = divided()
  for (const toMove of ['B', 'W'] as Color[]) {
    const { lead, win, owner, moves } = await engine.read({ board, toMove, komi: 6.5, width: 0 })
    expect(owner[4 * 9 + 1]).toBeGreaterThan(0.8)
    expect(owner[4 * 9 + 7]).toBeLessThan(-0.8)
    expect(Math.abs(lead + 6.5)).toBeLessThan(2.5)
    expect(win).toBeLessThan(0.2)
    expect(moves).toEqual([])
  }
})

test('мёртвый камень внутри чужой стенки отдан хозяину земли', async () => {
  const board = divided({ white: ['bb'] })
  const { owner } = await engine.read({ board, toMove: 'B', komi: 6.5, width: 0 })
  expect(owner[1 * 9 + 1]).toBeGreaterThan(0.6)
})

test('лучшие ходы разрешены правилами, первый ничего не теряет, чужие места не предлагаем', async () => {
  const board = new Board(9)
  board.play({ color: 'B', point: 'ee' })
  const { moves } = await engine.read({ board, toMove: 'W', komi: 6.5, width: 3 })
  expect(moves).toHaveLength(3)
  expect(moves[0]!.lost).toBe(0)
  for (const { point } of moves) expect(board.refusal('W', point)).toBeNull()
  const only = ['aa', 'ab', 'ba']
  const near = await engine.read({ board, toMove: 'W', komi: 6.5, width: 3, only })
  for (const { point } of near.moves) expect(only).toContain(point)
})

test('на маленькой доске считают доигрывания, а отменённый запрос не отвечает', async () => {
  const board = Board.from({ size: 5, black: ['ca', 'cb', 'cc', 'cd', 'ce'], white: [] })
  const { lead, owner } = await engine.read({ board, toMove: 'W', komi: 0, width: 3 })
  expect(lead).toBe(25)
  expect(owner[0]).toBeGreaterThan(0.8)
  const control = new AbortController()
  control.abort(new Error('закрыли'))
  const asked = engine.read({ board, toMove: 'W', komi: 0, width: 0 }, control.signal)
  await expect(asked).rejects.toThrow('закрыли')
})
