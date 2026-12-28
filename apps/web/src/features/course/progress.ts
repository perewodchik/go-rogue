// Пройденные занятия лежат там же, где прочитанные страницы: так их сливает и отправляет общий прогресс.
import { markRead, type Saved } from '../../model/index.ts'
import type { Course } from './courses.ts'
import type { Lesson } from './lessons/index.ts'

const keyOf = ({ id }: Lesson) => `course/${id}`

export const isPassed = (state: Saved, lesson: Lesson): boolean => !!state.read[keyOf(lesson)]
export const markPassed = (lesson: Lesson): void => markRead(keyOf(lesson))
/** Первое непройденное занятие. Прошли все: null. */
export const nextIn = (state: Saved, { lessons }: Course): Lesson | null =>
  lessons.find((lesson) => !isPassed(state, lesson)) ?? null
export const passedIn = (state: Saved, { lessons }: Course): number =>
  lessons.filter((lesson) => isPassed(state, lesson)).length
