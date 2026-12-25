// Что стоит на полосе сверху: одно главное дело. Начатая смесь, новая смесь, ошибки, первая тема или урок.
import { type ExerciseRef, findLesson, problems, route, topics } from '@tropa/content'
import { i18n } from '@tropa/i18n'
import {
  allSkills,
  chooseMix,
  chooseTasks,
  exerciseOf,
  isDone,
  openMix,
  type Saved,
} from '../../model/index.ts'
import type { Activity } from '../../nav/index.ts'
import { pictureOf, type Picture } from './picture.ts'

export interface MainThing {
  title: string
  text: string
  label: string
  /** null: пока идти только на тропу. */
  start: Activity | null
  /** Ошибки, если главное другое. */
  repeat?: string
  pile: Picture[]
}
/** Первые задачи приходят с этим уроком. */
const FIRST = '0.02'
const PILE = 3

const pileOf = (refs: ExerciseRef[]): Picture[] =>
  refs
    .map(exerciseOf)
    .flatMap((step) => (step ? [pictureOf(step)] : []))
    .filter(({ black, white }) => black.length || white.length)
    .slice(0, PILE)

export function chooseMain(state: Saved, now: number): MainThing {
  const mistakes = state.fix.filter(exerciseOf)
  const main = mixThing(state, now)
  if (main) return { ...main, ...(mistakes.length && { repeat: repeatLabel(mistakes.length) }) }
  return repeatThing(mistakes) ?? topicThing(state) ?? lessonThing(state)
}

const repeatLabel = (n: number) =>
  i18n.now.t('Повторить {n} ошибку|Повторить {n} ошибки|Повторить {n} ошибок', { n })

function mixThing(state: Saved, now: number): MainThing | null {
  const { t } = i18n.now
  // Новую смесь выбираем и тогда, когда старая не закончена: от этого зависит счёт случайных чисел.
  const left = openMix(state)?.items
  const fresh = chooseMix(state, now)
  if (left)
    return {
      title: t('Смесь не закончена'),
      text: t(
        'Осталась {n} задача. Можно продолжить с того же места.|Осталось {n} задачи. Можно продолжить с того же места.|Осталось {n} задач. Можно продолжить с того же места.',
        { n: left.length },
      ),
      label: t('Продолжить'),
      start: { kind: 'mix' },
      pile: pileOf(left),
    }
  if (!fresh.length) return null
  const due = allSkills(state, now).filter((skill) => skill.due).length
  return {
    title: t('Смесь из {n} задачи|Смесь из {n} задач|Смесь из {n} задач', { n: fresh.length }),
    text: due
      ? t(
          'Начнём с темы, которую пора освежить. Название узнаете после ответа.|Начнём с {n} тем, которые пора освежить. Названия узнаете после ответа.|Начнём с {n} тем, которые пора освежить. Названия узнаете после ответа.',
          { n: due },
        )
      : t('Темы перемешаны, название узнаете после ответа. Так видно, находите ли вы приём сами.'),
    label: t('Решать смесь'),
    start: { kind: 'mix', items: fresh },
    pile: pileOf(fresh),
  }
}

function repeatThing(mistakes: ExerciseRef[]): MainThing | null {
  const { t } = i18n.now
  if (!mistakes.length) return null
  return {
    title: t('{n} задача на повторение|{n} задачи на повторение|{n} задач на повторение', {
      n: mistakes.length,
    }),
    text: t('Здесь то, что не получилось с первого раза.'),
    label: t('Решать'),
    start: { kind: 'mistakes' },
    pile: pileOf(mistakes),
  }
}

function topicThing(state: Saved): MainThing | null {
  const { t } = i18n.now
  const topic = topics.find((item) => chooseTasks(state, item).length)
  if (!topic) return null
  return {
    title: t(topic.title),
    text: t('Когда откроется вторая тема, здесь появится смесь.'),
    label: t('Решать задачи'),
    start: { kind: 'topic', topic: topic.id },
    pile: pileOf(chooseTasks(state, topic)),
  }
}

function lessonThing(state: Saved): MainThing {
  const { t } = i18n.now
  const steps = route.filter((step) => !isDone(state, step.id)).findIndex((step) => step.id === FIRST)
  const l = t(findLesson(FIRST)!.title)
  return {
    title: t('Задачи приходят из уроков'),
    text:
      steps > 0
        ? t(
            'Первые откроет урок «{l}», до него {n} шаг по тропе.|Первые откроет урок «{l}», до него {n} шага по тропе.|Первые откроет урок «{l}», до него {n} шагов по тропе.',
            { l, n: steps },
          )
        : t('Первые откроет урок «{l}».', { l }),
    label: t('На тропу'),
    start: null,
    pile: problems[FIRST]!.map(({ line, ...position }) => ({ ...position, moves: line })),
  }
}
