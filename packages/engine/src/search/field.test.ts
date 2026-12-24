import { EMPTY, Grid, NOWHERE, otherSide, type Side } from '@tropa/go'
import { expect, test } from 'vitest'
import { seededRandom } from '../../../../tests/support/random.ts'
import { Field } from './field.ts'

/** Одно дыхание или больше: так видит группу обычная доска. */
const inAtari = (grid: Grid, at: number) => grid.liberties(at, 2) === 1

function isDoomed(grid: Grid, at: number, side: Side): boolean {
  if (grid.around.some((step) => grid.cells[at + step] === otherSide(side) && inAtari(grid, at + step)))
    return false
  const next = grid.copy()
  next.play(at, side)
  return inAtari(next, at)
}

function compare(field: Field, grid: Grid, side: Side): void {
  const points = grid.points()
  const stones = points.filter((at) => grid.cells[at] !== EMPTY)
  const legal = points.filter((at) => grid.copy().play(at, side) >= 0)
  const empty = points.filter((at) => grid.cells[at] === EMPTY)
  expect(field.ko).toBe(grid.ko)
  expect([...field.cells]).toEqual([...grid.cells])
  expect([...field.empties.slice(0, field.free)].sort((a, b) => a - b)).toEqual(empty)
  expect(stones.filter((at) => field.lastLiberty(at) !== NOWHERE)).toEqual(
    stones.filter((at) => inAtari(grid, at)),
  )
  expect(empty.filter((at) => field.isLegal(at, side))).toEqual(legal)
  expect(legal.filter((at) => field.isDoomed(at, side))).toEqual(
    legal.filter((at) => isDoomed(grid, at, side)),
  )
}

test.each([1, 2, 3, 4])('быстрая доска видит то же, что обычная, начало %i', (seed) => {
  const random = seededRandom(seed)
  const grid = new Grid(9)
  let field = Field.from(grid)
  let side: Side = 1
  for (let turn = 0; turn < 250; turn++) {
    const at = grid.points()[(random() * 81) | 0]!
    if (grid.copy().play(at, side) < 0) continue
    grid.play(at, side)
    field.play(at, side)
    side = otherSide(side)
    compare(field, grid, side)
    if (turn % 50 === 0) field = Field.from(grid)
  }
})
