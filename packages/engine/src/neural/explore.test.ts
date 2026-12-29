import { BLACK, Grid } from '@tropa/go'
import { expect, test } from 'vitest'
import { explore, type Glance, type Sight } from './explore.ts'

const grid = new Grid(7)
const [trap, calm, punish] = [grid.index(1, 1), grid.index(3, 3), grid.index(1, 2)]
const moves = (...list: [number, number][]) => list.map(([move, share]) => ({ move, share }))
const first: Glance = { lead: 0, win: 0.5, moves: moves([trap, 1], [calm, 0.4]) }

/** Ловушка на вид хороша, но ответ снимает двадцать очков. Спокойный ход ничего не меняет. */
const sight = (): Sight => ({
  asked: 0,
  look(place) {
    this.asked++
    const isTrap = place.cells[trap] !== 0
    if (isTrap && place.cells[punish] !== 0) return { lead: -20, win: 0.02, moves: [] }
    if (isTrap) return { lead: -4, win: 0.4, moves: moves([punish, 1]) }
    return { lead: 0, win: 0.5, moves: [] }
  },
})
const world = { random: () => 0, now: () => 0, slice: 7, breathe: async () => {} }

test('перебор видит ответ соперника и уходит от хода, который хорош только на первый взгляд', async () => {
  const tried = await explore(grid, BLACK, first, sight(), { looks: 30, ms: 1, least: 1 }, world)
  expect(tried[0]).toMatchObject({ move: calm, lead: 0 })
  expect(tried.find(({ move }) => move === trap)!.lead).toBeLessThan(-5)
})

test('сеть спрашивают не больше положенного, а медленный телефон всё равно посмотрит несколько ходов', async () => {
  const eyes = sight()
  let time = 0
  const slow = { ...world, now: () => (time += 1000) }
  await explore(grid, BLACK, first, eyes, { looks: 30, ms: 1, least: 3 }, slow)
  expect(eyes.asked).toBe(3)
  const none = await explore(grid, BLACK, { ...first, moves: [] }, eyes, { looks: 9, ms: 1, least: 1 }, world)
  expect(none).toEqual([])
})
