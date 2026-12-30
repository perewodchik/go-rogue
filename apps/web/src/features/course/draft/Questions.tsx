// Шаги 4 и 5: позиция и варианты ответа под буквами.
// Дальше пускает только хороший ход, после него доска закрыта.
import { Button, NoteBox } from '@tropa/ui'
import { useMemo, useState } from 'react'
import { LessonBoard } from '../FigureBoard.tsx'
import { framesOf, nameOf, turnAfter } from '../positions.ts'
import { type Answer, cornerView, optionsOf, type Question } from './line.ts'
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
      next={isLast ? 'Далее' : 'Следующая позиция'}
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
  const { setup, ask, answers, title } = question
  const [point, setPoint] = useState<string>()
  const [isSolved, setSolved] = useState(false)
  const answerTo = (name?: string) => answers.find(({ points }) => name && points.split(' ').includes(name))
  const answer = answerTo(point)
  const frames = useMemo(() => framesOf(setup, point), [setup, point])
  const options = useMemo(() => optionsOf(question), [question])
  const pick = (name: string) => {
    const picked = answerTo(name)
    if (isSolved || !picked) return
    setPoint(name)
    if (picked.grade === 'good') setSolved(true)
  }
  return (
    <div className={styles['row']}>
      <LessonBoard
        frames={frames}
        at={point ? 1 : 0}
        setup={setup}
        label={title}
        isAsked={!isSolved}
        onPick={(picked) => pick(nameOf(picked))}
        aim={(name) => (!isSolved && name !== point && options[name] ? turnAfter(setup) : null)}
        {...(!isSolved && { letters: options })}
        {...(!isWhole && { shown: VIEW })}
        {...(answer && { verdict: VERDICTS[answer.grade] })}
      />
      <div className={styles['side']}>
        <div className={styles['content']}>
          <p className={styles['count']}>{count}</p>
          <h3>{title}</h3>
          <p>{ask}</p>
          {!isSolved && (
            <div className={styles['options']} role="group" aria-label="Варианты ответа">
              {Object.entries(options).map(([name, letter]) => (
                <button key={name} type="button" aria-pressed={name === point} onClick={() => pick(name)}>
                  <b>{letter}</b> {name}
                </button>
              ))}
            </div>
          )}
          {point && answer && <Reply point={point} answer={answer} />}
        </div>
        {isSolved && (
          <Button variant="primary" onClick={onNext}>
            {next}
          </Button>
        )}
      </div>
    </div>
  )
}

function Reply({ point, answer }: { point: string; answer: Answer }) {
  return (
    <NoteBox tone={TONES[answer.grade]} role="status">
      <b>
        {point}. {answer.cost}.
      </b>{' '}
      {answer.why}
    </NoteBox>
  )
}
