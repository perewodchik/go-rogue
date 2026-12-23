// Что добавит в задачи следующий урок.
import { findLesson, positions, problems, topicOfLesson } from '@tropa/content'
import { route } from '@tropa/content'
import { i18n } from '@tropa/i18n'
import { isDone, lessonNumber, lessonOfPosition, type RouteStep, type Saved } from '../../model/index.ts'

export interface NextLesson {
  id: string
  number: number
  title: string
  gift: string
  /** Сколько шагов до него по тропе. */
  steps: number
  when: string
}
const giftOf = (lesson: string) => ({
  problems: problems[lesson]?.length ?? 0,
  positions: positions.filter((_, i) => lessonOfPosition(i) === lesson).length,
})
const isLesson = (step: RouteStep) => step.kind === 'lesson'

export function nextLesson(state: Saved): NextLesson | null {
  const { t } = i18n.now
  const todo = route.filter((step) => !isDone(state, step.id))
  const first = todo.find(isLesson)
  if (!first) return null
  const generous = todo.find((step) => {
    const gift = giftOf(step.id)
    return isLesson(step) && (gift.problems || gift.positions)
  })
  const step = generous ?? first
  const steps = todo.indexOf(step)
  return {
    id: step.id,
    number: lessonNumber(step),
    title: t(findLesson(step.id)!.title),
    gift: giftText(step.id),
    steps,
    when: steps
      ? t('До него {n} шаг по тропе|До него {n} шага по тропе|До него {n} шагов по тропе', { n: steps })
      : t('Следующий урок'),
  }
}

function giftText(id: string): string {
  const { t } = i18n.now
  const lesson = findLesson(id)!
  const gift = giftOf(id)
  if (gift.problems)
    return t(
      'Добавит {n} задачу в тему «{t}».|Добавит {n} задачи в тему «{t}».|Добавит {n} задач в тему «{t}».',
      { n: gift.problems, t: t(topicOfLesson(id)?.title ?? lesson.title) },
    )
  if (gift.positions)
    return t(
      'Откроет {n} позицию, которую можно доиграть.|Откроет {n} позиции, которые можно доиграть.|Откроет {n} позиций, которые можно доиграть.',
      { n: gift.positions },
    )
  const skill = t(lesson.skill)
  return /[.!?。⟧]$/.test(skill) ? skill : `${skill}.`
}
