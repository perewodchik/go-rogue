// Задачи из колоды прототипа: по ним сценарий знает решение.
import { readFileSync } from 'node:fs'
import { crop } from '../../packages/board/src/view/crop.ts'
import type { Diagram, LessonStep } from './lessons.ts'
import { progressAt } from './states.ts'
import { passStep, type Table } from './table.ts'

const problemsOf = (lesson: string): Diagram[] => {
  const window: { TropaContent?: { pick: Record<string, Diagram[]> } } = {}
  new Function('window', readFileSync('design/concepts/tropa/js/data/content.js', 'utf8'))(window)
  return window.TropaContent!.pick[lesson]!
}

export async function passProblem(table: Table, lesson: string, index: number): Promise<void> {
  const d = problemsOf(lesson)[index]!
  const step: LessonStep = { kind: 'solve', d }
  await passStep(table, step, crop({ size: d.n ?? 9, black: d.b, white: d.w, moves: d.v }))
}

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
