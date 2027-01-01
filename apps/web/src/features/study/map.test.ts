import { expect, test } from 'vitest'
import { fold, type Spot, type TreeMap } from './map.ts'

/** Партия из count ходов и ветка в три хода после пятого. */
function mapWith(count: number, hasBranch: boolean): TreeMap {
  const spots = new Map<number, Spot>()
  const add = (id: number, column: number, row: number, from: number | null) => {
    const before = from === null ? null : spots.get(from)!
    spots.set(id, {
      id,
      column,
      row,
      from: before && { id: before.id, column: before.column, row: before.row },
    })
  }
  for (let i = 0; i <= count; i++) add(i, i, 0, i ? i - 1 : null)
  if (hasBranch) [100, 101, 102].forEach((id, i) => add(id, 6 + i, 1, i ? id - 1 : 5))
  return { spots, columns: count + 1, rows: hasBranch ? 2 : 1 }
}

test('партия ложится строками по десять ходов, начало стоит на полях', () => {
  const { cells, lines, height } = fold(mapWith(39, false), 10)
  expect(height).toBe(4)
  expect(lines.map(({ first }) => first)).toEqual([1, 11, 21, 31])
  expect(cells.get(0)).toMatchObject({ x: -1, y: 0 })
  expect(cells.get(10)).toMatchObject({ x: 9, y: 0 })
  expect(cells.get(11)).toMatchObject({ x: 0, y: 1 })
})

test('ветка стоит под своей строкой, следующая строка ниже неё', () => {
  const { cells } = fold(mapWith(20, true), 10)
  expect(cells.get(100)).toMatchObject({ x: 5, y: 1 })
  expect(cells.get(11)!.y).toBeGreaterThan(2)
})

test('на одном месте двух ходов не бывает', () => {
  const places = [...fold(mapWith(30, true), 10).cells.values()].map(({ x, y }) => `${x} ${y}`)
  expect(new Set(places).size).toBe(places.length)
})
