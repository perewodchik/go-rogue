import { expect, test } from 'vitest'
import { Board, blocksOf, score, sumUp } from './index.ts'

/** Доска 5×5: чёрным левая сторона и угол, белым правая, между ними стенки. */
const board = Board.from({
  size: 5,
  black: ['ba', 'bb', 'bc', 'bd', 'be'],
  white: ['da', 'db', 'dc', 'dd', 'de', 'ec'],
})
const shapes = (counting: 'territory' | 'area') =>
  blocksOf(board, counting).map(({ color, points }) => `${color}${points.length}`)

test('по территории каждый закрытый кусок отдельно', () => {
  expect(shapes('territory').sort()).toEqual(['B5', 'W2', 'W2'])
})

test('по площади свои камни соединяют куски', () => {
  expect(shapes('area').sort()).toEqual(['B10', 'W10'])
})

test('итог складывается из кусков, пленников и коми', () => {
  const known = { prisoners: { B: 3, W: 1 }, komi: 5.5 }
  expect(sumUp(board, 'territory', known)).toEqual({
    B: { land: 5, more: 3, komi: 0, all: 8 },
    W: { land: 4, more: 1, komi: 5.5, all: 10.5 },
  })
  const area = sumUp(board, 'area', known)
  expect(area).toMatchObject({ B: { land: 5, more: 5, all: 10 }, W: { land: 4, more: 6, all: 15.5 } })
  // Тот же счёт, что в конце партии.
  const { B, W } = score(board, [], 5.5)
  expect([B.all, W.all]).toEqual([area.B.all, area.W.all])
})
