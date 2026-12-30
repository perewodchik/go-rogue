// Занятие без новой линии: на что смотреть, когда выбираешь вариант, и доски, где выбирают сами.
import { useI18n } from '@tropa/i18n'
import { useMemo, useState } from 'react'
import { LessonBoard } from '../FigureBoard.tsx'
import { framesOf } from '../positions.ts'
import { Foot } from './Foot.tsx'
import { claimsOf, Frame, type Step } from './Frame.tsx'
import type { CardProps } from './LineCard.tsx'
import { type ChoiceLesson, cornerView, type Point } from './line.ts'
import { Questions } from './Questions.tsx'
import styles from './corners.module.css'

const VIEW = cornerView(0)

export function ChoiceCard({ title, lesson, onPassed, onNext }: CardProps<ChoiceLesson>) {
  const { points, boards, sources } = lesson
  const finish = () => {
    onPassed()
    onNext()
  }
  const steps: Step[] = [
    {
      title: 'Четыре вопроса',
      about: 'Задайте их себе, прежде чем играть выученное.',
      claims: points.map(({ title, proof }) => ({ name: title, proof })),
      show: (next) => <Points points={points} onDone={next} />,
    },
    {
      title: 'Выберите сами',
      about: 'Угол тот же, а соседи разные. Какой ход подходит именно здесь?',
      claims: claimsOf(boards),
      show: () => <Questions list={boards} isWhole onDone={finish} />,
    },
  ]
  return <Frame {...{ title, steps, sources }} />
}

function Points({ points, onDone }: { points: Point[]; onDone(): void }) {
  const { t } = useI18n()
  const [at, setAt] = useState(0)
  const { title, text, setup, line, isWhole } = points[at]!
  const frames = useMemo(() => framesOf(setup, line), [setup, line])
  return (
    <div className={styles['row']}>
      <LessonBoard
        key={at}
        frames={frames}
        at={frames.length - 1}
        setup={`${setup} - -`}
        label={t(title)}
        {...(!isWhole && { shown: VIEW })}
      />
      <div className={styles['side']}>
        <div className={styles['content']}>
          <p className={styles['count']}>{t('{k} из {n}', { k: at + 1, n: points.length })}</p>
          <h3>{t(title)}</h3>
          <p>{t(text)}</p>
        </div>
      </div>
      <Foot onNext={at + 1 < points.length ? () => setAt(at + 1) : onDone} />
    </div>
  )
}
