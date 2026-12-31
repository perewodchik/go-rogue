// Занятие курса «Приёмы»: попробовать, разобрать, найти самому, повторить вперемешку.
import { useMemo } from 'react'
import { Again } from '../corners/Again.tsx'
import { Frame, type Step } from '../corners/Frame.tsx'
import type { CardProps } from '../corners/LineCard.tsx'
import { spaced } from '../Source.tsx'
import { Series } from '../shapes/ShapeCard.tsx'
import type { Task, TesujiLesson } from './lesson.ts'
import { lookFor, positionOf } from './table.ts'
import { TaskAsk } from './TaskAsk.tsx'
import { TrickSlide } from './TrickSlides.tsx'

/** Откуда позиции шага. Про партии из базы сказано в источниках всего занятия. */
const claimsOf = (list: Task[]) =>
  list.flatMap(({ position }) => {
    const { source } = positionOf({ position })
    return source ? [{ name: spaced(source), proof: { article: source } }] : []
  })

export function TesujiCard({ title, lesson, onPassed, onNext }: CardProps<TesujiLesson>) {
  const { lead, tricks, tasks, sources } = lesson
  const steps: Step[] = [
    {
      title: 'Попробуйте',
      about: 'Ошибаться можно: сразу после этого будет разбор.',
      claims: claimsOf(tricks.slice(0, 1)),
      show: (next) => <TaskAsk look={tricks[0]!} text={lead} why={tricks[0]!.why} onNext={next} />,
    },
    {
      title: 'Разбор',
      about: 'Как работает каждый приём, ход за ходом.',
      claims: claimsOf(tricks),
      show: (next) => (
        <Series key="tricks" list={tricks} onDone={next}>
          {(trick, count, onNext) => <TrickSlide {...{ trick, count, onNext }} />}
        </Series>
      ),
    },
    {
      title: 'Найдите ход',
      about: 'Шесть новых позиций. Соперник отвечает лучшим ходом.',
      claims: claimsOf(tasks),
      show: (next) => (
        <Series key="tasks" list={tasks} onDone={next}>
          {(task, count, onNext) => <TaskAsk look={task} why={task.why} {...{ count, onNext }} />}
        </Series>
      ),
    },
    {
      title: 'Вперемешку',
      about: 'Те же позиции, но доска повёрнута и цвета другие. Каждую решите без ошибок.',
      claims: claimsOf([...tricks, ...tasks]),
      show: () => (
        <Shuffled
          list={[...tasks, ...tricks]}
          onDone={() => {
            onPassed()
            onNext()
          }}
        />
      ),
    },
  ]
  return <Frame {...{ title, steps, sources }} count="tesuji" />
}

/** Каждый раз другая сторона доски и другой цвет. */
export const Shuffled = ({ list, onDone }: { list: Task[]; onDone(): void }) => (
  <Again list={list} onDone={onDone}>
    {({ position, why }, round, count, onNext) => <Turned {...{ position, why, round, count, onNext }} />}
  </Again>
)
type TurnedProps = Task & { round: number; count: string; onNext(isClean: boolean): void }
function Turned({ position, why, round, count, onNext }: TurnedProps) {
  const look = useMemo(() => lookFor(position, round), [position, round])
  return <TaskAsk {...{ look, why, count, onNext }} />
}
