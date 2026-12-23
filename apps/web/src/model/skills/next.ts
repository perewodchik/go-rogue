// Один совет: какой темой заняться сейчас и почему.
import type { ExerciseRef, Topic } from '@tropa/content'
import { route, topicOfLesson } from '@tropa/content'
import { i18n, type Message } from '@tropa/i18n'
import type { Saved } from '../saved/types.ts'
import { currentStep, isDone, lessonOfPosition, stepTitle } from '../trail.ts'
import { chooseMix, chooseTasks, type Random } from './choose.ts'
import { evidenceOf } from './evidence.ts'
import { keyOf } from './exercises.ts'
import { allSkills, type Skill } from './skill-of.ts'

/** Что откроет кнопка. */
export type AdviceAction =
  | { open: 'mix'; items: ExerciseRef[] }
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

const solve = (topic: Topic) => ({
  label: 'Решать задачи',
  action: { open: 'topic', topic: topic.id } as const,
})
const chooseRival = { label: 'Выбрать соперника', action: { open: 'play' } as const }

export function nextAdvice(state: Saved, now: number, random: Random = Math.random): Advice {
  const skills = allSkills(state, now).filter((skill) => skill.open)
  const items = chooseMix(state, now, 8, random)
  const mix = { label: 'Решать смесь', action: { open: 'mix', items } as const }
  return (
    refresh(skills, items.length ? mix : null) ??
    firstOf(skills, (skill) => secondRung(state, skill, random)) ??
    (items.length ? thirdRung(skills, mix) : null) ??
    fourthRung(skills) ??
    nextLesson(state, skills.length > 0)
  )
}

function firstOf(skills: Skill[], advise: (skill: Skill) => Advice | null): Advice | null {
  for (const skill of skills) {
    const advice = advise(skill)
    if (advice) return advice
  }
  return null
}

type Way = Pick<Advice, 'label' | 'action'>
function refresh(skills: Skill[], mix: Way | null): Advice | null {
  const [due] = skills.filter((skill) => skill.due).sort((a, b) => a.dueAt! - b.dueAt!)
  if (!due) return null
  const date = i18n.now.date(due.last!)
  const why = { t: 'Пора освежить: последний верный ответ был {d}.', v: { d: date } }
  return { topic: due.topic, why, ...(mix ?? solve(due.topic)) }
}

/** Урок пройден, второй ступени нет. */
function secondRung(state: Saved, { topic, level, facts }: Skill, random: Random): Advice | null {
  const { met, kind, have, need } = facts[1]!
  if (met || level >= 2) return null
  if (kind === 'position') return finishPosition(state, topic)
  const { ok } = evidenceOf(state, topic.id)
  if (chooseTasks(state, topic, 5, random).every((ref) => ok?.[keyOf(ref)])) return null
  const why = have
    ? {
        t: 'До второй ступени осталась {n} задача с первого раза.|До второй ступени осталось {n} задачи с первого раза.|До второй ступени осталось {n} задач с первого раза.',
        v: { n: need - have },
      }
    : { t: 'Урок пройден, задач ещё не решали.' }
  return { topic, why, ...solve(topic) }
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

function thirdRung(skills: Skill[], mix: Way): Advice | null {
  const third = skills.find((skill) => skill.level === 2)
  const why = { t: 'Задачи получаются. Теперь узнайте приём без подсказки, в смеси.' }
  return third ? { topic: third.topic, why, ...mix } : null
}
function fourthRung(skills: Skill[]): Advice | null {
  const fourth = skills.find((skill) => skill.level === 3 && skill.max === 4)
  const why = { t: 'В задачах тема держится. Теперь ищите её в партии.' }
  return fourth ? { topic: fourth.topic, why, ...chooseRival } : null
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
