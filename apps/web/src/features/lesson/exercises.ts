import { type District, type ExerciseRef, problems, route, topicOfLesson, turnStep } from '@tropa/content'
import { currentDistrict, finishStep, getSaved, isDone, isSolved } from '../../model/index.ts'
import type { Step } from './teaching.ts'
import { aimOf } from './texts.ts'

/** Задача для смеси: приём не назван, а позиция повёрнута, чтобы её не узнали. */
export function disguise(step: Step, seed: number): Step {
  if (step.kind !== 'solve') return step
  const aim = aimOf(step.task || step.goal || '')
  return aim ? { ...turnStep(step, seed), aim } : step
}

/** Район, в котором проходят урок. */
export const homeOf = (lesson: string): District =>
  route.find((step) => step.id === lesson)?.district ?? currentDistrict(getSaved())

/** Уроки, все задачи которых решены, получают свою отметку на тропе. */
export function markSolved(refs: readonly ExerciseRef[]): void {
  for (const lesson of new Set(refs.map((ref) => ref.lesson))) {
    const state = getSaved()
    const topic = topicOfLesson(lesson)
    const all = problems[lesson]
    const solved = topic && all?.every((_, i) => isSolved(state, topic.id, { lesson, i }))
    if (solved && !isDone(state, `drill-${lesson}`)) finishStep(`drill-${lesson}`)
  }
}
