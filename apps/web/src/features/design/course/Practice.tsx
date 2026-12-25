// Практика занятия: у хода не «верно или нет», а цена. Ответ выбирают на доске или в списке.
import { Button, cx, StepDots } from '@tropa/ui'
import { useMemo, useState } from 'react'
import styles from './course.module.css'
import { LessonBoard } from './FigureBoard.tsx'
import { framesOf, toPoint } from './positions.ts'
import { type Grade, type Task, TASKS } from './practice-tasks.ts'

const LETTERS = ['A', 'B', 'C']
const GRADES: Record<Grade, string> = { good: 'Хорошо', fine: 'Можно', weak: 'Слабее' }
const VERDICTS = { good: 'good', fine: 'last', weak: 'cross' } as const

export function Practice() {
  const [at, setAt] = useState(0)
  const [chosen, setChosen] = useState<number | null>(null)
  const task = TASKS[at]!
  const answer = chosen === null ? null : task.answers[chosen]!
  const frames = useMemo(() => framesOf(task.setup, answer?.point), [task, answer])
  const letters = useMemo(
    () => Object.fromEntries(task.answers.map(({ point }, i) => [point, LETTERS[i]!])),
    [task],
  )
  const pick = (point: string) => {
    const found = task.answers.findIndex((own) => toPoint(own.point) === point)
    if (found >= 0) setChosen(found)
  }
  const next = () => {
    setAt((at + 1) % TASKS.length)
    setChosen(null)
  }
  return (
    <div className={styles['row']}>
      <LessonBoard
        frames={frames}
        at={answer ? 1 : 0}
        setup={task.setup}
        label={task.ask}
        letters={letters}
        onPick={pick}
        {...(answer && { verdict: VERDICTS[answer.grade] })}
      />
      <div className={styles['practice']}>
        <StepDots label={`Позиция ${at + 1} из ${TASKS.length}`} at={at} count={TASKS.length} />
        <h4>{task.ask}</h4>
        <Answers task={task} chosen={chosen} onChoose={setChosen} />
        {answer ? (
          <Button variant="primary" onClick={next}>
            {at + 1 < TASKS.length ? 'Дальше' : 'Начать заново'}
          </Button>
        ) : (
          <p>Нажмите на букву на доске или в списке. После ответа можно посмотреть и другие ходы.</p>
        )}
      </div>
    </div>
  )
}

interface AnswersProps {
  task: Task
  chosen: number | null
  onChoose(answer: number): void
}

/** До ответа видны только буквы, после него у каждого хода своя цена. */
const Answers = ({ task, chosen, onChoose }: AnswersProps) => (
  <ul>
    {task.answers.map(({ point, grade, cost, why }, i) => (
      <li key={point}>
        <button
          type="button"
          aria-pressed={i === chosen}
          className={cx(chosen !== null && styles[grade])}
          onClick={() => onChoose(i)}
        >
          <b>{LETTERS[i]}</b>
          {chosen === null ? (
            <span>{`Пойти на ${LETTERS[i]}`}</span>
          ) : (
            <span>
              <strong>{GRADES[grade]}</strong> <small>{cost}</small>
              {i === chosen && <em>{why}</em>}
            </span>
          )}
        </button>
      </li>
    ))}
  </ul>
)
