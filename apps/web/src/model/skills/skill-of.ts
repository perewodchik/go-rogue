// Тема человека: какие задачи уже открыты и какие решены. Решить задачу достаточно один раз.
import { type ExerciseRef, type Topic, topics } from '@tropa/content'
import type { Saved } from '../saved/types.ts'
import { evidenceOf } from './evidence.ts'
import { keyOf, problemsOf, type Question, quizOf } from './exercises.ts'

export interface Skill {
  topic: Topic
  /** Пройден хотя бы один урок темы. */
  open: boolean
  /** Задачи пройденных уроков. Нет задач, тогда вопросы этих уроков. */
  tasks: ExerciseRef[]
  solved: number
  /** Сколько позиций темы доиграно с победой. */
  won: number
  /** Какая часть всей темы сделана, от 0 до 1. Считаем и то, что ещё не открыто. */
  share: number
}

/** Решён ли вопрос. */
export const isSolved = (state: Saved, topic: string, ref: ExerciseRef): boolean =>
  !!evidenceOf(state, topic).ok?.[keyOf(ref)]

export const isOpen =
  (state: Saved) =>
  ({ ref }: Question): boolean =>
    !!state.done[ref.lesson]

export function skillOf(state: Saved, topic: Topic): Skill {
  const problems = problemsOf(topic)
  const isOwn = (question: Question) => isSolved(state, topic.id, question.ref)
  const opened = problems.filter(isOpen(state))
  const tasks = opened.length ? opened : quizOf(topic).filter(isOpen(state))
  const { pos } = evidenceOf(state, topic.id)
  const won = topic.positions.filter((index) => pos?.[index] || state.done[`pos-${index}`]).length
  const whole = problems.length ? problems : quizOf(topic)
  const all = whole.length + topic.positions.length
  return {
    topic,
    open: topic.lessons.some((id) => state.done[id]),
    tasks: tasks.map(({ ref }) => ref),
    solved: tasks.filter(isOwn).length,
    won,
    share: all ? (whole.filter(isOwn).length + won) / all : 0,
  }
}
export const allSkills = (state: Saved): Skill[] => topics.map((topic) => skillOf(state, topic))
