// Шаги 4 и 5: позиция и свободный ход на доске. Дальше пускает только хороший ход.
import { Button, NoteBox } from '@tropa/ui'
import { useMemo, useState } from 'react'
import { LessonBoard } from '../FigureBoard.tsx'
import { framesOf, nameOf } from '../positions.ts'
import { type Answer, canPlay, cornerView, type Question } from './line.ts'
import { ProofLine } from './Sources.tsx'
import styles from './CornersDraft.module.css'

const VIEW = cornerView(0)
const VERDICTS = { good: 'good', fine: 'last', weak: 'cross' } as const
const TONES = { good: 'ok', fine: 'plain', weak: 'bad' } as const

interface QuestionsProps {
  list: Question[]
  /** Показать всю доску, а не угол. */
  isWhole?: boolean
  onDone(): void
}
export function Questions({ list, isWhole, onDone }: QuestionsProps) {
  const [at, setAt] = useState(0)
  const isLast = at + 1 === list.length
  return (
    <Ask
      key={at}
      question={list[at]!}
      count={`${at + 1} из ${list.length}`}
      isWhole={isWhole}
      next={isLast ? 'К следующему шагу' : 'Дальше'}
      onNext={isLast ? onDone : () => setAt(at + 1)}
    />
  )
}

interface AskProps {
  question: Question
  count: string
  isWhole?: boolean | undefined
  next: string
  onNext(): void
}
function Ask({ question, count, isWhole, next, onNext }: AskProps) {
  const { setup, ask, answers, title, proof } = question
  const [point, setPoint] = useState<string>()
  const [isSolved, setSolved] = useState(false)
  const answer = answers.find(({ points }) => point && points.split(' ').includes(point))
  const frames = useMemo(() => framesOf(setup, point), [setup, point])
  const pick = (picked: string) => {
    const name = nameOf(picked)
    if (!canPlay(setup, name)) return
    setPoint(name)
    if (answers.some((own) => own.grade === 'good' && own.points.split(' ').includes(name))) setSolved(true)
  }
  return (
    <div className={styles['row']}>
      <LessonBoard
        frames={frames}
        at={point ? 1 : 0}
        setup={setup}
        label={title}
        isAsked={!isSolved}
        onPick={pick}
        {...(!isWhole && { shown: VIEW })}
        {...(point && { verdict: VERDICTS[answer?.grade ?? 'weak'] })}
      />
      <div className={styles['side']}>
        <p className={styles['count']}>{count}</p>
        <h3>{title}</h3>
        <p>{ask}</p>
        {point && <Reply point={point} answer={answer} />}
        {isSolved && (
          <>
            <ProofLine proof={proof} />
            <Button variant="primary" onClick={onNext}>
              {next}
            </Button>
          </>
        )}
        <p className={styles['hint']}>
          {isSolved ? 'Можно посмотреть и другие ходы.' : 'Нажмите на доску. Пробовать можно сколько угодно.'}
        </p>
      </div>
    </div>
  )
}

function Reply({ point, answer }: { point: string; answer: Answer | undefined }) {
  if (!answer)
    return (
      <NoteBox role="status">{point}: этого хода в разборе нет, цену не скажем. Попробуйте другой.</NoteBox>
    )
  return (
    <NoteBox tone={TONES[answer.grade]} role="status">
      <b>
        {point}. {answer.cost}.
      </b>{' '}
      {answer.why}
    </NoteBox>
  )
}
