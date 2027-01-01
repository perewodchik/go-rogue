import { articleOf, type LessonStep, topicOfLesson } from '@tropa/content'
import type { Lesson, PersonId, Topic } from '@tropa/content'
import { addMiss, addMistake, record } from '../../model/index.ts'
import { close, type Route } from '../../nav/index.ts'
import type { Desk, SheetContent } from '../../table/index.ts'

/** Кто учит, за каким столом и ради чего. */
export interface Teaching {
  desk: Desk
  mentor: PersonId
  /** Урок. Нет: решают задачи. */
  lesson?: Lesson
  /** Порядковый номер урока на тропе: виден в строке шагов. */
  lessonNumber?: number
  /** Темы вперемешку: называем их только после ответа. */
  mix?: {
    onAnswer(clean: boolean): void
    /** Подборка: ошибки повторяют в конце, и последняя задача может оказаться не последней. */
    returns?: () => boolean
    /** Экзамен: уйти в учебник посреди него нельзя, поэтому называем только тему. */
    exam?: true
  }
  /** Сколько вопросов решили раньше: смесь можно бросить и продолжить. */
  before?: number
  /** Повтор ошибок: на каких местах из count они стояли. Ряд шагов от повтора не растёт. */
  repeat?: { places: readonly number[]; count: number }
  /** Камень с задачами: считаем, сколько раз там ошиблись. */
  stop?: string
}
export type Step = LessonStep & {
  /** Цель без названия приёма. Есть у задач в смеси. */
  aim?: string
  /** Урок, о котором спрашивают, если своего места в материалах у вопроса нет: так на экзамене. */
  about?: string
}
export interface StepContext extends Teaching {
  steps: NonNullable<SheetContent['steps']>
  last: boolean
  /** Сколько раз ошиблись: со второго показываем верный пункт. Уходили назад и вернулись: счёт прежний. */
  tries: { misses: number }
  /** Шаг уже решён, его решают ещё раз. В прогресс это не идёт. */
  again: boolean
  /** Ответ принят. Дальше можно уйти и назад, шаг останется решённым. */
  solved(result: Answered): void
}
export type Answered = 'clean' | 'miss'
/** Показали, решено с первого раза или с ошибками. */
export type StepResult = 'shown' | Answered

const pageAt = (page: string): Route => ({ screen: 'book', place: { shelf: 'manual', page } })
export const manualPage = (topic: Topic): Route => pageAt(topic.page)
/** Страница про сам урок, а если её нет, про его тему. */
export const lessonPage = (lesson: string, topic: Topic): Route => pageAt(articleOf(lesson) ?? topic.page)
export function topicOf(step: Step): Topic | undefined {
  const lesson = step.ref?.lesson ?? step.about
  return lesson === undefined ? undefined : topicOfLesson(lesson)
}

/** Встать из-за стола посреди занятия. */
export function leaveFor(desk: Desk, route: Route): never {
  desk.leave()
  close(route)
  throw desk.signal.reason
}

/** Запоминает каждый ответ. На уроке учатся: ошибок там не считаем и на повторение не откладываем. */
export function tellAnswer({ ref }: Step, context: StepContext, ok: boolean): void {
  const { lesson, mix, again, tries, stop } = context
  if (!ok) tries.misses++
  if (!ok && !again && stop) addMiss(stop)
  const { misses } = tries
  if (!ref || again) return
  if (!ok && !lesson) addMistake(ref)
  const first = ok ? !misses : misses === 1
  record({ type: 'answer', ref, ok, first, hint: ok && misses > 1, mix: !!mix, taught: !!lesson })
}
