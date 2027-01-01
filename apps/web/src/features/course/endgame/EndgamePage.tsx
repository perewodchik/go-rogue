// Одно занятие курса «Конец партии»: попробовать, разобрать, решить самому, повторить на повёрнутой доске.
import { useI18n } from '@tropa/i18n'
import { useMemo, useState } from 'react'
import { Back } from '../Back.tsx'
import { Again } from '../corners/Again.tsx'
import { dayOf } from '../corners/day.ts'
import { Frame, type Step } from '../corners/Frame.tsx'
import type { Course } from '../courses.ts'
import { goCourse, toCourse } from '../links.ts'
import { markPassed } from '../progress.ts'
import { Series } from '../shapes/ShapeCard.tsx'
import { LineSlide } from '../tesuji/TrickSlides.tsx'
import { ENDGAME_MIX } from './briefs.ts'
import { EndgameAsk } from './EndgameAsk.tsx'
import type { EndgameLesson, Idea, Task } from './lesson.ts'
import { ENDGAME } from './lessons/index.ts'
import { endgameMixFor } from './mix.ts'
import { slideOf } from './slide.ts'
import { lookFor, SIZE } from './table.ts'

export default function EndgamePage({ course, id }: { course: Course; id: string }) {
  const { t } = useI18n()
  const at = course.lessons.findIndex((own) => own.id === id)
  const brief = course.lessons[at]!
  const finish = () => {
    markPassed(brief)
    goCourse(course.lessons[at + 1]?.id ?? course.id)
  }
  return (
    <>
      <Back to={toCourse(course.id)} label={t(course.title)} />
      {id === ENDGAME_MIX ? (
        <Mix title={brief.title} onDone={finish} />
      ) : (
        <Card key={id} title={brief.title} lesson={ENDGAME.find((own) => own.id === id)!} onDone={finish} />
      )}
    </>
  )
}

const Shuffled = ({ list, onDone }: { list: Task[]; onDone(): void }) => (
  <Again list={list} onDone={onDone}>
    {(task, round, count, onNext) => <Turned {...{ task, round, count, onNext }} />}
  </Again>
)
interface TurnedProps {
  task: Task
  round: number
  count: string
  onNext(isClean: boolean): void
}
/** Каждый раз другая сторона доски и другой цвет. */
function Turned({ task: { position, why }, round, count, onNext }: TurnedProps) {
  const look = useMemo(() => lookFor(position, round), [position, round])
  return <EndgameAsk {...{ look, why, count, onNext }} />
}

function Mix({ title, onDone }: { title: string; onDone(): void }) {
  const [list] = useState(() => endgameMixFor(dayOf(Date.now())))
  const steps: Step[] = [
    {
      title: 'Решите сами',
      about: 'Решённая с ошибкой позиция вернётся в конце.',
      show: () => <Shuffled {...{ list, onDone }} />,
    },
  ]
  return <Frame {...{ title, steps }} sources={SOURCES} count="endgame" />
}
const SOURCES = [{ book: 'endgame 43–155', about: 'порядок тем, позиции и слова свои' }]

interface CardProps {
  title: string
  lesson: EndgameLesson
  onDone(): void
}
function Card({ title, lesson: { lead, ideas, tasks, sources }, onDone }: CardProps) {
  const series = (list: Task[], onNext: () => void) => (
    <Series key={list.length} list={list} onDone={onNext}>
      {(task, count, next) => <Straight {...{ task, count }} onNext={next} />}
    </Series>
  )
  const steps: Step[] = [
    {
      title: 'Попробуйте',
      about: 'Ошибаться можно: сразу после этого будет разбор.',
      show: (next) => series(ideas.slice(0, 1), next),
    },
    {
      title: 'Разбор',
      about: lead,
      show: (next) => (
        <Series key="ideas" list={ideas} onDone={next}>
          {(idea, count, onNext) => <IdeaSlide {...{ idea, count, onNext }} />}
        </Series>
      ),
    },
    {
      title: 'Решите сами',
      about: 'Новые позиции. Сначала посчитайте, потом нажимайте.',
      show: (next) => series(tasks, next),
    },
    {
      title: 'Вперемешку',
      about: 'Те же позиции, но доска повёрнута и цвета другие. Каждую решите без ошибок.',
      show: () => <Shuffled list={tasks} onDone={onDone} />,
    },
  ]
  return <Frame {...{ title, steps, sources }} count="endgame" />
}

function Straight({
  task: { position, why },
  count,
  onNext,
}: Omit<TurnedProps, 'round' | 'onNext'> & { onNext(): void }) {
  const look = useMemo(() => ({ position }), [position])
  return <EndgameAsk {...{ look, why, count, onNext }} />
}

const NO_SIGNS: string[] = []
function IdeaSlide({ idea, count, onNext }: { idea: Idea; count: string; onNext(): void }) {
  const { title, steps } = idea
  const { setup, line } = useMemo(() => slideOf(idea), [idea])
  return <LineSlide size={SIZE} signs={NO_SIGNS} {...{ title, setup, line, steps, count, onNext }} />
}
