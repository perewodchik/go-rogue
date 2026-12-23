import { type ExerciseRef, findLesson, type LessonStep, lessonSteps, problemSteps } from '@tropa/content'

/** Вопрос по ссылке из прогресса. Урок могли переписать, тогда его больше нет. */
export function exerciseOf(ref: ExerciseRef): LessonStep | undefined {
  if ('i' in ref) return problemSteps(ref.lesson)[ref.i]
  const lesson = findLesson(ref.lesson)
  return lesson && lessonSteps(lesson)[ref.step]
}
