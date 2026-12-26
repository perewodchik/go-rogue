// Один совет: какой темой заняться сейчас и почему.
import type { Topic } from '@tropa/content'
import { route, topicOfLesson } from '@tropa/content'
import { i18n, type Message } from '@tropa/i18n'
import type { Saved } from '../saved/types.ts'
import { currentStep, isDone, lessonOfPosition, stepTitle } from '../trail.ts'
import { allSkills, type Skill } from './skill-of.ts'

/** Что откроет кнопка. */
export type AdviceAction =
  | { open: 'topic'; topic: string }
  | { open: 'position'; index: number }
  | { open: 'lesson'; id: string }
  | { open: 'play' }
  | { open: 'trail' }
export interface Advice {
  topic: Topic | null
  why: Message
  label: string
  action: AdviceAction
}

const chooseRival = { label: 'Выбрать соперника', action: { open: 'play' } as const }

export function nextAdvice(state: Saved): Advice {
  const skills = allSkills(state).filter((skill) => skill.open)
  for (const skill of skills) {
    const advice = solveRest(skill) ?? finishPosition(state, skill.topic)
    if (advice) return advice
  }
  return nextLesson(state, skills.length > 0)
}

/** Урок пройден, а задачи остались. */
function solveRest({ topic, tasks, solved }: Skill): Advice | null {
  const left = tasks.length - solved
  if (!left) return null
  const why = solved
    ? {
        t: 'В теме осталась {n} задача.|В теме осталось {n} задачи.|В теме осталось {n} задач.',
        v: { n: left },
      }
    : { t: 'Урок пройден, задач ещё не решали.' }
  return { topic, why, label: 'Решать задачи', action: { open: 'topic', topic: topic.id } }
}

/** Позиции темы, которые уже можно доиграть. */
export const openPositions = (state: Saved, topic: Topic): number[] =>
  topic.positions.filter((index) => {
    const lesson = lessonOfPosition(index)
    return !!lesson && isDone(state, lesson)
  })

function finishPosition(state: Saved, topic: Topic): Advice | null {
  const index = openPositions(state, topic).find((i) => !isDone(state, `pos-${i}`))
  if (index === undefined) return null
  return {
    topic,
    why: { t: 'Уроки пройдены. Проверьте тему за доской: доиграйте позицию.' },
    label: 'Доиграть позицию',
    action: { open: 'position', index },
  }
}

function nextLesson(state: Saved, started: boolean): Advice {
  const lesson = route.find((step) => step.kind === 'lesson' && !isDone(state, step.id))
  const current = currentStep(state)
  if (!lesson || !current)
    return {
      topic: null,
      why: { t: 'Все открытые темы подтверждены. Дальше их проверят партии.' },
      ...chooseRival,
    }
  const topic = topicOfLesson(lesson.id) ?? null
  const { t } = i18n.now
  const name = t(stepTitle(lesson))
  if (current.id !== lesson.id)
    return {
      topic,
      why: {
        t: 'Сначала шаг «{s}» на тропе, за ним урок «{l}».',
        v: { s: t(stepTitle(current)), l: name },
      },
      label: 'На тропу',
      action: { open: 'trail' },
    }
  return {
    topic,
    why: started
      ? { t: 'Пройденное подтверждено. Следующий урок: «{l}».', v: { l: name } }
      : { t: 'Навыки появятся после первых уроков. Начните с урока «{l}».', v: { l: name } },
    label: 'Начать урок',
    action: { open: 'lesson', id: lesson.id },
  }
}
