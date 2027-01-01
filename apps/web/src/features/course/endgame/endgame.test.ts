import { describe, expect, it, test } from 'vitest'
import { framesOf, nameOn } from '../positions.ts'
import { ENDGAME_BRIEFS, ENDGAME_MIX } from './briefs.ts'
import { ENDGAME } from './lessons/index.ts'
import { endgameMixFor } from './mix.ts'
import { pricesAround } from './prices.ts'
import { slideOf } from './slide.ts'
import { boardOf, POSITION_NAMES, type Position, positionOf, SIZE, split } from './table.ts'

const LOOKS = [0, 1, 2, 3, 4, 5, 6, 7].flatMap((turn) =>
  [false, true].map((isSwapped) => ({ turn, isSwapped })),
)
const play = (position: Position, line: string, first = position.turn) =>
  framesOf(boardOf(position, first), line, SIZE)

test('списки занятий и содержание совпадают', () => {
  expect(ENDGAME_BRIEFS.map(({ id }) => id)).toEqual([...ENDGAME.map(({ id }) => id), ENDGAME_MIX])
})
test('позиция стоит в курсе один раз, лишних в приложении нет', () => {
  const used = ENDGAME.flatMap(({ ideas, tasks }) => [...ideas, ...tasks]).map(({ position }) => position)
  expect(used.toSorted()).toEqual(POSITION_NAMES.toSorted())
})
test('каждый день двенадцать разных позиций', () => {
  for (let day = 20_000; day < 20_060; day++) {
    const names = endgameMixFor(day).map(({ position }) => position)
    expect(new Set(names).size, `день ${day}`).toBe(12)
  }
})
test('верная цена есть среди ответов', () => {
  for (const gap of [1, 2, 3, 4, 5, 6, 9]) expect(pricesAround(gap)).toContain(gap)
})
describe.each(ENDGAME)('занятие $id', ({ ideas, tasks }) => {
  it('слова разбора кончаются вместе с ходами', () => {
    for (const idea of ideas) {
      const { setup, line } = slideOf(idea)
      expect(idea.steps.length, idea.position).toBeGreaterThan(1)
      expect(split(line)).toHaveLength(idea.steps.length - 1)
      framesOf(setup, line, SIZE)
    }
  })
  it.each([...ideas, ...tasks])('$position: ответ один и сходится со счётом', ({ position }) => {
    const { leads, price, options, sente, turn } = positionOf({ position })
    if (price) expect(leads[0] - leads[1]).toBe(price.gap)
    if (options) {
      expect(options.filter(({ loss }) => !loss)).toHaveLength(1)
      expect(options.length).toBeGreaterThan(2)
    }
    if (sente) expect(sente.line.startsWith(sente.point)).toBe(true)
    expect(['B', 'W']).toContain(turn)
  })
  it.each([...ideas, ...tasks])('$position: ходы возможны при любом повороте', ({ position }) => {
    for (const look of LOOKS) {
      const own = positionOf({ position, ...look })
      // Расставляя камни по одному, можно случайно снять соседа: на доске должны стоять все.
      const [start] = play(own, '')
      expect(start!.black.map((point) => nameOn(SIZE, point)).toSorted()).toEqual(split(own.black).toSorted())
      expect(start!.white.map((point) => nameOn(SIZE, point)).toSorted()).toEqual(split(own.white).toSorted())
      play(own, own.line)
      if (own.price) {
        play(own, own.price.black, 'B')
        play(own, own.price.white, 'W')
      }
      for (const { point } of own.options ?? []) play(own, point)
      if (own.sente) play(own, own.sente.line)
    }
  })
  it.each([...ideas, ...tasks])('$position: доигрывание кончается при любом верном ходе', ({ position }) => {
    const own = positionOf({ position })
    const walk = (at: number, moves: string): void => {
      const { good, bad } = own.tree![at]!
      expect(good.length).toBeGreaterThan(0)
      expect(bad.every(([point, loss]) => loss > 0 && !good.some(([fine]) => fine === point))).toBe(true)
      for (const [point, reply, next] of good) {
        const line = `${moves} ${point} ${reply || '-'}`
        play(own, line)
        if (next !== null) walk(next, line)
      }
    }
    if (own.tree) walk(0, '')
  })
})
