// Задачи тем: по ним сценарий знает решение.
import { problemSteps } from '../../packages/content/src/index.ts'
import { asShown } from './lessons.ts'
import { progressAt } from './states.ts'
import { passStep, solveStep, type Table } from './table.ts'

/** Задача стоит на целой доске. */
export const passProblem = (table: Table, lesson: string, index: number): Promise<void> =>
  passStep(table, asShown(problemSteps(lesson)[index]!), { x0: 0, y0: 0 })

/** То же, но «Дальше» ещё не нажали. */
export const solveProblem = (table: Table, lesson: string, index: number): Promise<void> =>
  solveStep(table, asShown(problemSteps(lesson)[index]!), { x0: 0, y0: 0 })

/** Начатая смесь из трёх вопросов: две темы, одна из них дважды. Вопросы с вариантами не поворачиваются. */
export const QUESTIONS = [
  { lesson: '0.06', step: 2, right: 'Нужно ответить' },
  { lesson: '0.04', step: 3, right: 'Нет, сначала ход в другом месте' },
  { lesson: '0.06', step: 4, right: 'Пас' },
]
export function mixState() {
  const base = progressAt(24, 7, { skill: true })
  const items = QUESTIONS.map(({ lesson, step }) => ({ lesson, step }))
  return { ...base, skill: { ...base.skill, $: { v: 1, read: [], mix: { items, res: [], was: {} } } } }
}
