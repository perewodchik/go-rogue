// Одно занятие курса «Атака и защита»: попробовать, разобрать, выбрать самому, повторить на повёрнутой доске.
import { useI18n } from '@tropa/i18n'
import { useMemo } from 'react'
import { Back } from '../Back.tsx'
import { Again } from '../corners/Again.tsx'
import { Frame, type Step } from '../corners/Frame.tsx'
import type { Course } from '../courses.ts'
import { goCourse, toCourse } from '../links.ts'
import { markPassed } from '../progress.ts'
import { Series } from '../shapes/ShapeCard.tsx'
import { LineSlide } from '../tesuji/TrickSlides.tsx'
import { AttackAsk } from './AttackAsk.tsx'
import type { AttackLesson, Idea, Place } from './lesson.ts'
import { ATTACK } from './lessons/index.ts'
import { positionOf, split, turned, turnFor } from './table.ts'

export default function AttackPage({ course, id }: { course: Course; id: string }) {
  const { t } = useI18n()
  const at = course.lessons.findIndex((own) => own.id === id)
  const brief = course.lessons[at]!
  const lesson = ATTACK.find((own) => own.id === id)!
  const finish = () => {
    markPassed(brief)
    goCourse(course.lessons[at + 1]?.id ?? course.id)
  }
  return (
    <>
      <Back to={toCourse(course.id)} label={t(course.title)} />
      <Frame
        key={id}
        title={brief.title}
        steps={stepsOf(lesson, finish)}
        sources={lesson.sources}
        count="games"
      />
    </>
  )
}

function stepsOf({ lead, ideas, places }: AttackLesson, onDone: () => void): Step[] {
  const again = (list: Place[]) => (
    <Again list={list} onDone={onDone}>
      {(place, round, count, onNext) => <Turned {...{ place, round, count, onNext }} />}
    </Again>
  )
  // Без разбора это сборная практика: тему не называют.
  if (!ideas.length) return [{ title: 'Выберите сами', about: lead, show: () => again(places) }]
  const series = (list: Place[], onNext: () => void) => (
    <Series key={list.length} list={list} onDone={onNext}>
      {({ position, why }, count, next) => (
        <AttackAsk position={positionOf(position)} {...{ why, count }} onNext={next} />
      )}
    </Series>
  )
  return [
    {
      title: 'Попробуйте',
      about: 'Ошибаться можно: сразу после этого будет разбор.',
      show: (next) => series(ideas.slice(0, 1), next),
    },
    {
      title: 'Разбор',
      about: lead,
      show: (next) => (
        <Series list={ideas} onDone={next}>
          {(idea, count, onNext) => <IdeaSlide {...{ idea, count, onNext }} />}
        </Series>
      ),
    },
    {
      title: 'Выберите сами',
      about: 'Новые места из партий. Подумайте о причине, потом нажимайте.',
      show: (next) => series(places, next),
    },
    {
      title: 'Вперемешку',
      about: 'Те же места, но доска повёрнута. Каждое решите без ошибок.',
      show: () => again([...places, ...ideas]),
    },
  ]
}

interface TurnedProps {
  place: Place
  round: number
  count: string
  onNext(isClean: boolean): void
}
function Turned({ place: { position, why }, round, count, onNext }: TurnedProps) {
  const own = useMemo(() => turned(positionOf(position), turnFor(round)), [position, round])
  return <AttackAsk position={own} {...{ why, count, onNext }} />
}

function IdeaSlide({ idea, count, onNext }: { idea: Idea; count: string; onNext(): void }) {
  const { title, steps } = idea
  const { setup, line, marks } = positionOf(idea.position)
  const [signs, shown] = useMemo(
    () => [
      split(marks),
      split(line)
        .slice(0, steps.length - 1)
        .join(' '),
    ],
    [marks, line, steps],
  )
  return <LineSlide {...{ title, setup, steps, signs, count, onNext }} line={shown} />
}
