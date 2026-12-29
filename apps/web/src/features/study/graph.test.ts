import { expect, test } from 'vitest'
import { coarseFirst, dotsOf } from './graph.ts'

test('график: чёрные впереди выше середины, потерю считают тому, кто ходил', () => {
  const line = [
    { id: 0, by: null },
    { id: 1, by: 'B' as const },
    { id: 2, by: 'W' as const },
    { id: 3, by: 'B' as const },
  ]
  const leads = new Map([
    [0, 0],
    [1, -8],
    [2, 20],
  ])
  const dots = dotsOf(line, leads)
  expect(dots.map(({ id }) => id)).toEqual([0, 1, 2])
  expect(dots.map(({ lost }) => lost)).toEqual([0, 8, 28])
  expect(dots[1]!.y).toBeGreaterThan(0.5)
  expect(dots[2]!.y).toBeCloseTo(0.06)
  expect(dots[1]!.x).toBeCloseTo(1 / 3)
})

test('сначала считают редкие ходы, и ни один не пропадает', () => {
  const line = Array.from({ length: 10 }, (_, i) => i + 100)
  const order = coarseFirst(line)
  expect(order.slice(0, 4)).toEqual([100, 108, 104, 102])
  expect([...order].sort()).toEqual(line)
  expect(coarseFirst([7])).toEqual([7])
})
