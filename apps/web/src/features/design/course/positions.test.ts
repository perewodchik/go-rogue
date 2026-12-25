import { describe, expect, it } from 'vitest'
import { CHAPTERS } from './lesson.ts'
import { framesOf, toPoint } from './positions.ts'
import { TASKS } from './practice-tasks.ts'

describe('ходы занятия', () => {
  it('читает пункт с координатами доски', () => {
    expect(['A19', 'Q16', 'T1', 'J10'].map(toPoint)).toEqual(['aa', 'pd', 'ss', 'ij'])
  })
  it('каждый рисунок можно сыграть по правилам', () => {
    for (const { figure } of CHAPTERS.flatMap(({ blocks }) => blocks)) {
      const count = figure.line?.split(' ').length ?? 0
      expect(framesOf(figure.setup, figure.line)).toHaveLength(count + 1)
    }
  })
  it('каждый ответ практики можно сыграть, и среди них есть хороший', () => {
    for (const { setup, answers } of TASKS) {
      answers.forEach(({ point }) => expect(framesOf(setup, point)).toHaveLength(2))
      expect(answers.some(({ grade }) => grade === 'good')).toBe(true)
    }
  })
})
