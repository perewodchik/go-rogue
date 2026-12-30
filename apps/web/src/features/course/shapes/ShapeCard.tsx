// Занятие про формы. Семь шагов:
// попробовать, разобрать, сравнить похожие, узнать, доказать на доске, вспомнить, порешать задачи.
import { useI18n } from '@tropa/i18n'
import { Fragment, type ReactNode, useState } from 'react'
import { Frame, type Step } from '../corners/Frame.tsx'
import type { CardProps } from '../corners/LineCard.tsx'
import type { ShapeLesson } from './lesson.ts'
import { Memory } from './Memory.tsx'
import { isBack } from './problems.ts'
import { Problems } from './Problems.tsx'
import { ProveAsk } from './ProveAsk.tsx'
import { Slides } from './Slides.tsx'
import { StatusAsk } from './StatusAsk.tsx'
import { TryShape } from './TryShape.tsx'

export function ShapeCard({ title, lesson, onPassed, onNext }: CardProps<ShapeLesson>) {
  const { forms, pairs, quiz, prove, sources } = lesson
  const claims = forms.map(({ title, proof }) => ({ name: title, proof }))
  const steps: Step[] = [
    {
      title: 'Попробуйте',
      about: 'Ошибиться нельзя: сначала просто скажите, что думаете.',
      show: (next) => <TryShape lesson={lesson} onDone={next} />,
    },
    {
      title: 'Разбор',
      about: 'Каждая форма и что будет, если первым ходит соперник или сама группа.',
      claims,
      show: (next) => <Slides list={slidesOf(lesson)} onDone={next} />,
    },
    {
      title: 'Почти такая же',
      about: 'Изменили одну мелочь. Изменился ли ответ?',
      claims,
      show: (next) => (
        <Series key="pairs" list={pairs} onDone={next}>
          {(pair, count, onNext) => <StatusAsk {...{ pair, count, onNext }} quiz={pair} />}
        </Series>
      ),
    },
    {
      title: 'Что с группой?',
      about: 'Шесть позиций подряд. Сначала ответьте, потом доска покажет почему.',
      claims,
      show: (next) => (
        <Series key="quiz" list={quiz} onDone={next}>
          {(own, count, onNext) => <StatusAsk {...{ count, onNext }} quiz={own} />}
        </Series>
      ),
    },
    {
      title: 'Докажите',
      about: 'Доиграйте позицию на доске. Иногда ходить не надо.',
      claims,
      show: (next) => (
        <Series key="prove" list={prove} onDone={next}>
          {(task, count, onNext) => <ProveAsk {...{ task, count, onNext }} />}
        </Series>
      ),
    },
    {
      title: 'По памяти',
      about: 'Углы и цвет меняются. Каждую форму узнайте с первого раза трижды.',
      claims,
      show: (next) => <Memory {...{ forms, onPassed }} onNext={next} />,
    },
    solveStep(lesson, onNext),
  ]
  return (
    <Frame {...{ title, steps, sources }} start={isBack(lesson.id) ? steps.length - 1 : 0} count="search" />
  )
}

const solveStep = (lesson: ShapeLesson, onNext: () => void): Step => ({
  title: 'Порешайте',
  about: 'Задачи Чо Чикуна с этими же формами. Можно сейчас, можно потом.',
  show: () => <Problems {...{ lesson, onNext }} />,
})

const slidesOf = ({ forms }: ShapeLesson) =>
  forms.flatMap(({ position, title, shows }) =>
    shows.map((show) => ({ ...show, title, look: { position }, isNamed: true })),
  )

interface SeriesProps<Item> {
  list: Item[]
  onDone(): void
  children(item: Item, count: string, next: () => void): ReactNode
}
/** Задания шага по очереди. */
export function Series<Item>({ list, onDone, children }: SeriesProps<Item>) {
  const { t } = useI18n()
  const [at, setAt] = useState(0)
  const next = at + 1 < list.length ? () => setAt(at + 1) : onDone
  return (
    <Fragment key={at}>{children(list[at]!, t('{k} из {n}', { k: at + 1, n: list.length }), next)}</Fragment>
  )
}
