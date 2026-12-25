// Урок тропы от первой диаграммы до следующего шага.
import {
  type Diagram,
  findLesson,
  lessonSteps,
  people,
  topicOfLesson,
  type Topic,
  type TrailStep,
} from '@tropa/content'
import { i18n } from '@tropa/i18n'
import {
  chooseTasks,
  currentStep,
  finishStep,
  getSaved,
  isDone,
  isSolved,
  lessonNumber,
  record,
  type RouteStep,
  skillOf,
} from '../../model/index.ts'
import { close, markFresh, open } from '../../nav/index.ts'
import type { Desk } from '../../table/index.ts'
import { RankedTopic } from './NamedTopic.tsx'
import { type Outcome, runSteps } from './run-steps.ts'
import { manualPage, type Step } from './teaching.ts'
import { withDot } from './texts.ts'
import styles from './lesson.module.css'

const EMPTY: Diagram = { text: '', size: 9, black: [], white: [], moves: [], labels: {}, marks: [] }

export const levelOf = (topic: Topic): number => skillOf(getSaved(), topic, Date.now()).level

export async function teachLesson(desk: Desk, stop: RouteStep): Promise<void> {
  const lesson = findLesson(stop.id)!
  const { teacher } = stop.district
  const topic = topicOfLesson(stop.id)
  const was = topic && levelOf(topic)
  const steps: Step[] = lessonSteps(lesson)
  if (!steps.length) steps.push({ kind: 'show', position: EMPTY })
  const outcome = await runSteps(steps, { desk, mentor: teacher, lesson })

  const fresh = !isDone(getSaved(), stop.id)
  finishStep(stop.id)
  record({ type: 'lesson', lesson: stop.id })
  if (fresh) markFresh(stop.id)
  const next = fresh ? currentStep(getSaved()) : undefined
  if (fresh) desk.cheer()
  const { t } = i18n.now
  const more = topic && secondWay(topic)
  const answer = await desk.ask({
    top: <LaidStone number={lessonNumber(stop)} />,
    mentor: { who: teacher },
    title: fresh ? t('Урок пройден') : t('Урок повторён'),
    body: withDot(t(lesson.skill)),
    note: outcomeText(outcome),
    foot: topic && (() => <RankedTopic brief topic={topic} from={was!} />),
    alt: more?.isQuiet ? undefined : more?.label,
    links: [
      { choice: 'again', label: t('Пройти заново'), icon: 'again' },
      ...(more?.isQuiet ? [{ choice: 'alt', label: more.label, icon: 'page' } as const] : []),
    ],
    go: next ? nextLabel(next) : t('На тропу'),
    onward: !!next,
  })
  if (answer === 'alt') return more!.go()
  if (answer === 'again') {
    close()
    return open({ kind: 'step', step: stop.id })
  }
  if (!next) return close()
  close({ screen: 'trail' })
  open({ kind: 'step', step: next.id })
}

/** Второй выход: закрепить тему задачами, а если они решены, прочитать страницу учебника. Она негромкая. */
function secondWay(topic: Topic) {
  const { t } = i18n.now
  const state = getSaved()
  const left = chooseTasks(state, topic).some((ref) => !isSolved(state, topic.id, ref))
  return left
    ? { label: t('Задачи по теме'), go: () => open({ kind: 'topic', topic: topic.id }), isQuiet: false }
    : { label: t('Страница учебника'), go: () => close(manualPage(topic)), isQuiet: true }
}

function nextLabel(next: TrailStep): string {
  const { t } = i18n.now
  if (next.kind === 'lesson') return t('Дальше: {s}', { s: t(findLesson(next.id)!.title) })
  return next.kind === 'duel' ? t('Дальше: {s}', { s: t(people[next.rival].name) }) : t('Дальше')
}
function outcomeText({ asked, clean }: Outcome): string {
  if (!asked) return ''
  return clean === asked ? i18n.now.t('Всё с первого раза.') : i18n.now.t('Ошибки ждут на вкладке «Задачи».')
}
/** Камень с номером урока ложится рядом с учителем. */
const LaidStone = ({ number }: { number: number }) => (
  <div className={styles['laid']}>
    <b>{number}</b>
  </div>
)
