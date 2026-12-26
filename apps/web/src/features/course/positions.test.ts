import { describe, expect, it } from 'vitest'
import { LESSONS } from './lessons/index.ts'
import { framesOf, lastPoint, toPoint } from './positions.ts'

describe('ходы занятий', () => {
  it('читает пункт с координатами доски', () => {
    expect(['A19', 'Q16', 'T1', 'J10'].map(toPoint)).toEqual(['aa', 'pd', 'ss', 'ij'])
  })
  it('прочерк пропускает очередь, и кружка на расставленных камнях нет', () => {
    expect(framesOf('A19 - T1 -')[0]).toMatchObject({ black: ['aa', 'ss'], white: [] })
    expect([lastPoint('A19 -'), lastPoint(''), lastPoint('A19')]).toEqual([null, null, 'aa'])
  })
  it.each(LESSONS)('$title: каждый рисунок можно сыграть по правилам', ({ chapters }) => {
    for (const { figure } of chapters.flatMap(({ blocks }) => blocks)) {
      const count = figure.line?.split(' ').length ?? 0
      expect(framesOf(figure.setup, figure.line)).toHaveLength(count + 1)
    }
  })
  it.each(LESSONS)('$title: каждый ответ можно сыграть, и среди них есть хороший', ({ tasks }) => {
    for (const { setup, answers } of tasks) {
      answers.forEach(({ point }) => expect(framesOf(setup, point)).toHaveLength(2))
      expect(answers.some(({ grade }) => grade === 'good')).toBe(true)
    }
  })
})
