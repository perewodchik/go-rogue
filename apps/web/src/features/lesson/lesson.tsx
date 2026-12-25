// Урок тропы от первой диаграммы до следующего шага.
import {
  type Diagram,
  findLesson,
  lessonSteps,
  people,
  route,
  topicOfLesson,
  type Topic,
  type TrailStep,
} from '@tropa/content'
import { i18n } from '@tropa/i18n'
import {
  currentStep,
  finishStep,
  getSaved,
  isDone,
  lessonNumber,
  record,
  type RouteStep,
  skillOf,
} from '../../model/index.ts'
import { close, markFresh, open } from '../../nav/index.ts'
import type { Desk } from '../../table/index.ts'
import { RankedTopic } from './NamedTopic.tsx'
import { runSteps } from './run-steps.ts'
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
  await runSteps(steps, { desk, mentor: teacher, lesson })

  const fresh = !isDone(getSaved(), stop.id)
  finishStep(stop.id)
  record({ type: 'lesson', lesson: stop.id })
  if (fresh) markFresh(stop.id)
  // Повторили: дальше по дороге, даже если там всё пройдено.
  const next = fresh ? currentStep(getSaved()) : route[route.indexOf(stop) + 1]
  if (fresh) desk.cheer()
  const { t } = i18n.now
  const answer = await desk.ask({
    top: <LaidStone number={lessonNumber(stop)} />,
    mentor: { who: teacher },
    title: fresh ? t('Урок пройден') : t('Урок повторён'),
    body: withDot(t(lesson.skill)),
    foot: topic && (() => <RankedTopic brief topic={topic} from={was!} />),
    links: [
      { choice: 'again', label: t('Пройти заново'), icon: 'again' },
      ...(topic ? [{ choice: 'alt', label: t('Страница учебника'), icon: 'page' } as const] : []),
    ],
    go: next ? nextLabel(next) : t('На тропу'),
    onward: !!next,
  })
  if (answer === 'alt') return close(manualPage(topic!))
  if (answer === 'again') {
    close()
    return open({ kind: 'step', step: stop.id })
  }
  if (!next) return close()
  close({ screen: 'trail' })
  open({ kind: 'step', step: next.id })
}

function nextLabel(next: TrailStep): string {
  const { t } = i18n.now
  if (next.kind === 'lesson') return t('Дальше: {s}', { s: t(findLesson(next.id)!.title) })
  return next.kind === 'duel' ? t('Дальше: {s}', { s: t(people[next.rival].name) }) : t('Дальше')
}
/** Камень с номером урока ложится рядом с учителем. */
const LaidStone = ({ number }: { number: number }) => (
  <div className={styles['laid']}>
    <b>{number}</b>
  </div>
)
