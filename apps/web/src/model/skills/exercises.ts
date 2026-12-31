// Что можно спросить по теме: задачи уроков и вопросы в конце уроков.
import { type ExerciseRef, findLesson, lessonSteps, problems, type Topic } from '@tropa/content'

export interface Question {
  ref: ExerciseRef
  /** Вопрос с вариантами ответа или счёт, а не ход на доске. */
  choice?: boolean
}

/** Имя вопроса в доказательствах: 0.09/1 это задача, 0.09:4 шаг урока. */
export const keyOf = (ref: ExerciseRef): string =>
  'step' in ref ? `${ref.lesson}:${ref.step}` : `${ref.lesson}/${ref.i}`

export const sameRef = (a: ExerciseRef, b: ExerciseRef): boolean => keyOf(a) === keyOf(b)

const cache = new Map<string, Question[]>()

/** Вопросы урока. Задача, показанная в уроке, сюда не входит: она считается среди задач. */
export function questionsOfLesson(id: string): Question[] {
  const known = cache.get(id)
  if (known) return known
  const lesson = findLesson(id)
  const steps = lesson ? lessonSteps(lesson) : []
  const questions = steps.flatMap(({ kind, ref }) =>
    kind !== 'show' && ref && 'step' in ref ? [{ ref, choice: kind === 'choice' || kind === 'count' }] : [],
  )
  cache.set(id, questions)
  return questions
}

export const problemsOf = (topic: Topic): Question[] =>
  topic.problems.flatMap((lesson) => (problems[lesson] ?? []).map((_, i) => ({ ref: { lesson, i } })))
export const quizOf = (topic: Topic): Question[] => topic.lessons.flatMap(questionsOfLesson)
