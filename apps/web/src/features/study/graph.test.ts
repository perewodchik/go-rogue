import { expect, test } from 'vitest'
import { coarseFirst, countTicks, dotsOf, leadTicks, missesOf, worstOf } from './graph.ts'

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

test('оси: открытый ход виден всегда, а соседние подписи на него не наезжают', () => {
  expect(countTicks(120, 58, 300).map(({ value }) => value)).toEqual([58, 0, 20, 40, 80, 100, 120])
  expect(countTicks(1, 0, 300).map(({ value }) => value)).toEqual([0, 1])
  expect(leadTicks({ top: 34, bottom: -34 }, undefined, 120).map(({ value }) => value)).toEqual([30, -30, 0])
  expect(leadTicks({ top: 34, bottom: -34 }, -3.4, 120).map(({ value }) => value)).toEqual([-3, 30, -30])
  // На телефоне график низкий: ноль не втиснуть, и он уступает.
  expect(leadTicks({ top: 10, bottom: -10 }, 9, 40).map(({ value }) => value)).toEqual([9, -10])
  // Чёрные впереди не были: место отдано белым.
  expect(leadTicks({ top: 5, bottom: -48 }, undefined, 200).map(({ value }) => value)).toEqual([-40, 5])
})

test('подписаны главные промахи, подписи не наезжают друг на друга и не выходят за край', () => {
  const line = Array.from({ length: 41 }, (_, id) => ({ id, by: id % 2 ? ('B' as const) : ('W' as const) }))
  const leads = new Map(line.map(({ id }) => [id, id < 9 ? 0 : id < 11 ? -20 : id < 40 ? 4 : -9]))
  const size = { width: 300, height: 90 }
  const misses = missesOf(worstOf(dotsOf(line, leads)), size)
  expect(misses.map(({ dot }) => [dot.count, dot.by, Math.round(dot.lost)])).toEqual([[9, 'B', 20]])
  for (const { left, top } of misses) {
    expect(left).toBeGreaterThanOrEqual(0)
    expect(left + 34).toBeLessThanOrEqual(300)
    expect(top + 18).toBeLessThanOrEqual(90)
  }
})

test('у самого большого промаха подпись есть, даже если над ним край, а под ним чужая точка', () => {
  const dot = (id: number, x: number, y: number, lost: number) => ({
    ...{ id, x, y, lost },
    ...{ count: id, by: 'W' as const, lead: 0 },
  })
  const [first] = missesOf([dot(1, 0.5, 0.06, 38), dot(2, 0.53, 0.25, 20)], { width: 300, height: 100 })
  expect(first).toMatchObject({ dot: { id: 1 }, left: 108, top: 0 })
})
