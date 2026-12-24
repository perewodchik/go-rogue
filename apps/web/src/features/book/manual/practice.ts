// «Попробовать»: уроки, задачи и позиции по теме страницы. Закрытое честно говорит, где откроется.
import { districts, findLesson, type ManualPage, positions, problems, program } from '@tropa/content'
import type { Translator } from '@tropa/i18n'
import type { IconName } from '@tropa/ui'
import {
  findStep,
  isDone,
  lessonNumber,
  lessonOfPosition,
  type Saved,
  stepStatus,
} from '../../../model/index.ts'
import type { Activity } from '../../../nav/index.ts'

export interface Task {
  icon: IconName
  name: string
  about: string
  /** Нет: ещё закрыто. */
  activity: Activity | null
}

export function practiceOf({ practice }: ManualPage, state: Saved, i18n: Translator): Task[] {
  return [
    ...practice.lessons.map((id) => lessonTask(id, state, i18n)),
    ...practice.problems.filter((id) => problems[id]).map((id) => problemTask(id, state, i18n)),
    ...practice.positions.filter((i) => positions[i]).map((i) => positionTask(i, state, i18n)),
  ]
}

/** Урок может быть ещё не написан: тогда название берём из программы. */
const lessonName = (id: string): string =>
  findLesson(id)?.title ??
  program.flatMap(({ sections }) => sections.flatMap(({ lessons }) => lessons)).find((x) => x.id === id)
    ?.title ??
  id

function lessonTask(id: string, state: Saved, { t }: Translator): Task {
  const step = findStep(id)
  const status = step && stepStatus(state, id)
  const about = () => {
    if (!step) return t('появится позже: {d}', { d: t(districtOf(id).name) })
    if (status === 'done') return t('пройден, можно повторить')
    if (status === 'now') return t('ваш следующий урок на тропе')
    const place = { d: t(step.district.name), k: lessonNumber(step) }
    return t('откроется на тропе: {d}, урок {k}', place)
  }
  return {
    icon: 'lesson',
    name: t('Урок «{t}»', { t: t(lessonName(id)) }),
    about: about(),
    activity: status && status !== 'lock' ? { kind: 'step', step: id } : null,
  }
}
function districtOf(lesson: string) {
  const stage = program.find(({ sections }) =>
    sections.some(({ lessons }) => lessons.some(({ id }) => id === lesson)),
  )
  return districts.find((district) => district.stage === stage?.number) ?? districts.at(-1)!
}

function problemTask(id: string, state: Saved, { t }: Translator): Task {
  const name = t(lessonName(id))
  const isOpen = isDone(state, id)
  return {
    icon: 'problem',
    name: t('Задачи «{t}»', { t: name }),
    about: isOpen
      ? t('{n} задача|{n} задачи|{n} задач', { n: problems[id]!.length })
      : t('откроются после урока «{t}»', { t: name }),
    activity: isOpen ? { kind: 'problems', lesson: id } : null,
  }
}

function positionTask(index: number, state: Saved, { t }: Translator): Task {
  const { title, goal, lesson } = positions[index]!
  const after = lessonOfPosition(index)
  const isOpen = !!after && isDone(state, after)
  return {
    icon: 'stones',
    name: t('Позиция «{t}»', { t: t(title) }),
    about: isOpen ? t(goal) : t('откроется после урока «{t}»', { t: t(lesson) }),
    activity: isOpen ? { kind: 'position', index } : null,
  }
}
