import { describe, expect, it, test } from 'vitest'
import type { Turn } from '../corners/line.ts'
import { framesOf, toPoint } from '../positions.ts'
import { ATTACK_BRIEFS } from './briefs.ts'
import { ATTACK } from './lessons/index.ts'
import positions from './positions.json' with { type: 'json' }
import { positionOf, split, turned } from './table.ts'

const TURNS: Turn[] = [0, 1, 2, 3, 4, 5, 6, 7]

test('списки занятий и содержание совпадают', () => {
  expect(ATTACK_BRIEFS.map(({ id }) => id)).toEqual(ATTACK.map(({ id }) => id))
})
test('позиция стоит в курсе один раз, лишних в приложении нет', () => {
  const used = ATTACK.flatMap(({ ideas, places }) => [...ideas, ...places]).map(({ position }) => position)
  expect(used.toSorted()).toEqual(Object.keys(positions).toSorted())
})
describe.each(ATTACK)('занятие $id', ({ ideas, places }) => {
  it('слова разбора кончаются вместе с ходами', () => {
    for (const { position, steps } of ideas) {
      const moves = split(positionOf(position).line).length
      expect(steps.length).toBeGreaterThan(1)
      expect(steps.length).toBeLessThanOrEqual(moves + 1)
    }
  })
  it.each([...ideas, ...places])('$position: один лучший ответ, цены не спорят', ({ position }) => {
    const { ask, answers } = positionOf(position)
    expect(answers.filter(({ isGood, best }) => isGood && !best)).toHaveLength(1)
    expect(answers.filter(({ isGood }) => !isGood).length).toBeGreaterThan(1)
    for (const { isGood, loss, due } of answers) {
      if (ask === 'move') expect(isGood ? loss <= 1.4 : loss >= 2.7).toBe(true)
      if (ask === 'force') expect(isGood ? due! >= 6.5 : due! <= 2).toBe(true)
    }
  })
  it.each([...ideas, ...places])('$position: ходы и камни на месте при любом повороте', ({ position }) => {
    for (const turn of TURNS) {
      const { ask, setup, line, marks, answers } = turned(positionOf(position), turn)
      const [start] = framesOf(setup, line)
      const stones = [...start!.black, ...start!.white]
      const signs = [
        marks,
        ...answers.flatMap(({ stones, fact }) => [stones ?? '', fact?.group?.stones ?? '']),
      ]
      for (const name of signs.flatMap(split)) expect(stones).toContain(toPoint(name))
      for (const { point, reply, stones, isGood } of answers)
        // У верного хода reply говорит, куда пойдёт соперник, если уйти: туда же, и вместе они не встанут.
        if (!stones) {
          const moves = [point, ...(isGood && ask === 'move' ? [] : [reply])].filter(Boolean)
          expect(framesOf(setup, moves.join(' ')).length).toBeGreaterThan(1)
        }
    }
  })
})
