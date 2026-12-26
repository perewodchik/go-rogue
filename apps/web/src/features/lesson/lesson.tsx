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
} from '../../model/index.ts'
import { close, markFresh, open } from '../../nav/index.ts'
import type { Desk } from '../../table/index.ts'
import { CountedTopic } from './NamedTopic.tsx'
import { runSteps } from './run-steps.ts'
import { SourceNote } from './SourceNote.tsx'
import { manualPage, type Step } from './teaching.ts'
import { withDot } from './texts.ts'
import styles from './lesson.module.css'

const EMPTY: Diagram = { text: '', size: 9, black: [], white: [], moves: [], labels: {}, marks: [] }

export async function teachLesson(desk: Desk, stop: RouteStep): Promise<void> {
  const lesson = findLesson(stop.id)!
  const { teacher } = stop.district
  const topic = topicOfLesson(stop.id)
  const steps: Step[] = lessonSteps(lesson)
  if (!steps.length) steps.push({ kind: 'show', position: EMPTY })
  let end: Ending | undefined
  await runSteps(steps, { desk, mentor: teacher, lesson }, () => {
    // К шагам вернулись и снова дошли до конца: урок засчитан один раз.
    end ??= finishLesson(desk, stop)
    return showEnding(desk, stop, { ...end, topic, count: steps.length })
  })
}

interface Ending {
  /** Урок пройден впервые. */
  fresh: boolean
  next: TrailStep | null | undefined
}
function finishLesson(desk: Desk, stop: RouteStep): Ending {
  const fresh = !isDone(getSaved(), stop.id)
  finishStep(stop.id)
  record({ type: 'lesson', lesson: stop.id })
  if (fresh) markFresh(stop.id)
  if (fresh) desk.cheer()
  // Повторили: дальше по дороге, даже если там всё пройдено.
  return { fresh, next: fresh ? currentStep(getSaved()) : route[route.indexOf(stop) + 1] }
}

interface EndingProps extends Ending {
  topic: Topic | undefined
  count: number
}
async function showEnding(desk: Desk, stop: RouteStep, props: EndingProps): Promise<void> {
  const { fresh, next, topic, count } = props
  const { t } = i18n.now
  const lesson = findLesson(stop.id)!
  const answer = await desk.ask({
    top: <LaidStone number={lessonNumber(stop)} />,
    mentor: { who: stop.district.teacher },
    // Все шаги пройдены, по кружкам к ним возвращаются.
    steps: { at: count, count },
    title: fresh ? t('Урок пройден') : t('Урок повторён'),
    body: withDot(t(lesson.skill)),
    foot:
      topic || lesson.sources.length
        ? () => (
            <>
              {topic && <CountedTopic brief topic={topic} />}
              {lesson.sources.length > 0 && <SourceNote sources={lesson.sources} />}
            </>
          )
        : undefined,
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
