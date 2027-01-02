// Урок тропы от первой диаграммы до следующего шага.
import {
  type Diagram,
  findLesson,
  lessonSteps,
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
import { type Desk, nextLabel } from '../../table/index.ts'
import { LearnedPicture } from './LearnedPicture.tsx'
import { CountedTopic } from './NamedTopic.tsx'
import { runSteps } from './run-steps.ts'
import { SourceNote } from './SourceNote.tsx'
import { lessonPage, type Step } from './teaching.ts'
import { type Technique, techniqueOf } from './technique.ts'
import { withDot } from './texts.ts'

/** Урок тропы, занятие курса, где тему разбирают подробно, и слова кнопки. */
const TESUJI = 'Подробнее в курсе «Приёмы»'
const ENDGAME = 'Подробнее в курсе «Конец партии»'
const COURSES: Record<string, readonly [lesson: string, label: string]> = {
  '3.13': ['snapback', TESUJI],
  '3.14': ['no-link', TESUJI],
  '2.33': ['last-moves', ENDGAME],
  '3.37': ['sente-gote', ENDGAME],
  '4.24': ['move-price', ENDGAME],
  '4.25': ['sente-gote', ENDGAME],
  '4.26': ['edge-tricks', ENDGAME],
  '4.28': ['still-open', ENDGAME],
  '5.25': ['move-price', ENDGAME],
  '5.26': ['edge-tricks', ENDGAME],
  '5.27': ['endgame-order', ENDGAME],
}

const EMPTY: Diagram = { text: '', size: 9, black: [], white: [], moves: [], labels: {}, marks: [] }

export async function teachLesson(desk: Desk, stop: RouteStep): Promise<void> {
  const lesson = findLesson(stop.id)!
  const { teacher } = stop.district
  const topic = topicOfLesson(stop.id)
  const steps: Step[] = lessonSteps(lesson)
  if (!steps.length) steps.push({ kind: 'show', position: EMPTY })
  const number = lessonNumber(stop)
  let end: Ending | undefined
  await runSteps(steps, { desk, mentor: teacher, lesson, lessonNumber: number }, () => {
    // К шагам вернулись и снова дошли до конца: урок засчитан один раз.
    end ??= finishLesson(desk, stop)
    const technique = techniqueOf(steps)
    return showEnding(desk, stop, { ...end, topic, count: steps.length, number, technique })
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

/** Лист под доской, картинке в нём тесно: приём показывает сама доска. */
const UNDER_BOARD = '(max-width: 760px), (max-aspect-ratio: 1/1)'
function layTechnique({ table }: Desk, { position, move, isAnswer }: Technique): void {
  table.lay(position)
  if (move && isAnswer) table.marks([{ point: move, kind: 'good' }])
}

interface EndingProps extends Ending {
  topic: Topic | undefined
  count: number
  number: number
  technique: Technique | null
}
async function showEnding(desk: Desk, stop: RouteStep, props: EndingProps): Promise<void> {
  const { fresh, next, topic, count, number, technique } = props
  const { t } = i18n.now
  const lesson = findLesson(stop.id)!
  const course = COURSES[stop.id]
  if (technique && matchMedia(UNDER_BOARD).matches) layTechnique(desk, technique)
  const answer = await desk.ask({
    mentor: { who: stop.district.teacher },
    // Все шаги пройдены, по делениям к ним возвращаются, а справа остаётся номер урока.
    steps: { at: count, count, number },
    picture: technique && <LearnedPicture technique={technique} />,
    title: fresh ? t('Урок пройден. Теперь вы знаете') : t('Урок повторён'),
    learned: t(lesson.title),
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
      ...(topic ? [{ choice: 'alt', label: t('Страница справочника'), icon: 'page' } as const] : []),
      ...(course ? [{ choice: 'course', label: t(course[1]), icon: 'page' } as const] : []),
    ],
    go: next ? nextLabel(next) : t('На тропу'),
    onward: !!next,
  })
  if (answer === 'alt') return close(lessonPage(stop.id, topic!))
  if (answer === 'course') return close({ screen: 'drills', course: true, lesson: course![0] })
  if (answer === 'again') {
    close()
    return open({ kind: 'step', step: stop.id })
  }
  if (!next) return close()
  close({ screen: 'trail' })
  open({ kind: 'step', step: next.id })
}
