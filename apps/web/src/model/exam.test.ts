// Экзамен главы: запас задач и вопросов настоящий, выбор каждый раз другой, проходной балл как обещано.
import {
  districts,
  examCounts,
  examTheory,
  findLesson,
  lessonSteps,
  refOf,
  topicOfLesson,
} from '@tropa/content'
import { Board, sumUp } from '@tropa/go'
import { describe, expect, it, test } from 'vitest'
import { EXAM, examMark, examOf, isExamPassed, judge, shuffle, takeQuestions } from './exam.ts'
import { blank } from './saved/v1.ts'
import { exerciseOf } from './skills/exercise-of.ts'
import { keyOf } from './skills/exercises.ts'

/** Случай, который можно повторить. */
const seeded = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647
  return seed / 2147483647
}

describe.each(districts.map((district) => [district.id, district] as const))('%s', (id, district) => {
  const stop = examOf(district)
  const theory = examTheory[id]!
  const own = new Set(district.steps.map((step) => step.id))

  it('экзамен стоит прямо перед хозяином', () => {
    expect(district.steps.at(-2)).toBe(stop)
  })
  it('задачи настоящие, из этой главы и без повторов, запаса хватает на две сдачи', () => {
    expect(new Set(stop.tasks).size).toBe(stop.tasks.length)
    expect(stop.tasks.length).toBeGreaterThanOrEqual(2 * EXAM.tasks)
    for (const name of stop.tasks) {
      const ref = refOf(name)
      expect(exerciseOf(ref)?.kind, name).toBe('solve')
      expect(own, name).toContain(ref.lesson)
    }
  })
  it('десять вопросов по теории: урок этой главы, есть статья, ответы разные', () => {
    expect(theory).toHaveLength(10)
    expect(new Set(theory.map(({ question }) => question)).size).toBe(10)
    for (const { lesson, right, wrong, explanation, question } of theory) {
      expect(own, question).toContain(lesson)
      expect(topicOfLesson(lesson)?.page, question).toBeTruthy()
      expect(new Set([right, ...wrong]).size, question).toBe(3)
      expect(explanation, question).toBeTruthy()
    }
  })
  it('вопросы не повторяют уроки дословно', () => {
    const known = new Set(
      [...own].flatMap((lesson) => {
        const found = findLesson(lesson)
        return found
          ? lessonSteps(found).flatMap((step) => (step.kind === 'choice' ? [step.question] : []))
          : []
      }),
    )
    expect(theory.filter(({ question }) => known.has(question))).toEqual([])
  })
  it('десять задач и четыре вопроса, со второй главы три задачи из прежних', () => {
    const { tasks, count, theory } = takeQuestions(district, seeded(5))
    // С храма одно место из десяти занимает счёт.
    expect(!!count).toBe(['temple', 'port', 'school', 'salon', 'hall'].includes(id))
    expect(new Set(tasks.map(keyOf)).size).toBe(EXAM.tasks - (count ? 1 : 0))
    expect(theory).toHaveLength(EXAM.theory)
    const older = tasks.filter(({ lesson }) => !own.has(lesson))
    expect(older).toHaveLength(district === districts[0] ? 0 : EXAM.older)
  })
  it('на пересдаче нет ни одной прежней задачи и ни одного прежнего вопроса', () => {
    const [first, second] = [takeQuestions(district, seeded(7)), takeQuestions(district, seeded(8))]
    const keys = first.tasks.map(keyOf)
    expect(second.tasks.filter((ref) => keys.includes(keyOf(ref)))).toEqual([])
    if (first.count) expect(second.count).not.toBe(first.count)
    expect(second.theory.filter((one) => first.theory.includes(one))).toEqual([])
  })
})

test('партии для счёта: у каждой главы свои, земля есть у обеих сторон', () => {
  const all = Object.values(examCounts).flat()
  expect(new Set(all.map(({ black }) => black.join())).size).toBe(30)
  for (const position of all) {
    const sums = sumUp(Board.from(position), 'territory', position.count)
    expect(Math.min(sums.B.land, sums.W.land)).toBeGreaterThan(position.size === 19 ? 20 : 8)
    expect(Math.abs(sums.B.all - sums.W.all) % 1).toBe(0.5)
  }
})
test('сдан: 8 задач и 3 вопроса, ни одним меньше', () => {
  const answers = (tasks: number, theory: number) => [
    ...Array.from({ length: EXAM.tasks }, (_, i) => i < tasks),
    ...Array.from({ length: EXAM.theory }, (_, i) => i < theory),
  ]
  expect(judge(answers(8, 3))).toEqual({ tasks: 8, theory: 3, passed: true })
  expect(judge(answers(7, 4)).passed).toBe(false)
  expect(judge(answers(10, 2)).passed).toBe(false)
})
test('решённая когда-то подборка печати не даёт, отметка о сдаче даёт', () => {
  const [tea] = districts
  const state = (id: string) => ({ ...blank(), done: { [id]: 1 as const } })
  expect(isExamPassed(state(examOf(tea!).id), tea!)).toBe(false)
  expect(isExamPassed(state(examMark(tea!)), tea!)).toBe(true)
})
test('перемешивание ничего не теряет', () => {
  expect(shuffle([1, 2, 3, 4, 5], seeded(3)).sort()).toEqual([1, 2, 3, 4, 5])
})
