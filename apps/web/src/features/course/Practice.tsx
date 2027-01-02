// Практика занятия: у хода не «верно или нет», а цена. Ответ выбирают на доске или в списке.
import { coordsOf, type Point, pointAt } from '@tropa/go'
import { useI18n } from '@tropa/i18n'
import { Button, cx, StepStones } from '@tropa/ui'
import { useMemo, useState } from 'react'
import styles from './course.module.css'
import { LessonBoard } from './FigureBoard.tsx'
import type { Grade, Task } from './lessons/index.ts'
import { type Frame, framesOf, nameOf, toPoint, turnAfter } from './positions.ts'

const LETTERS = ['A', 'B', 'C']
const VERDICTS = { good: 'good', fine: 'last', weak: 'cross' } as const

/** Находит симметрично идентичный вариант ответа на доске 19×19 (например, D16 вместо Q4 после Q16 D4). */
function findSymmetricAnswer(
  setupFrame: { black: Point[]; white: Point[] },
  answers: Task['answers'],
  clicked: Point,
): number {
  const bSet = new Set(setupFrame.black)
  const wSet = new Set(setupFrame.white)
  const last = 18
  for (let t = 1; t < 8; t++) {
    const tr = (p: Point): Point => {
      let [x, y] = coordsOf(p)
      if (t & 1) x = last - x
      if (t & 2) y = last - y
      return t & 4 ? pointAt(y, x) : pointAt(x, y)
    }
    if (setupFrame.black.every((p) => bSet.has(tr(p))) && setupFrame.white.every((p) => wSet.has(tr(p)))) {
      const mapped = tr(clicked)
      const found = answers.findIndex((own) => toPoint(own.point) === mapped)
      if (found >= 0) return found
    }
  }
  return -1
}

/** Какой это ответ: сам пункт или такой же по симметрии. */
function findAnswer(base: Frame, answers: Task['answers'], point: Point): number {
  const direct = answers.findIndex((own) => toPoint(own.point) === point)
  return direct < 0 ? findSymmetricAnswer(base, answers, point) : direct
}

interface PracticeProps {
  tasks: Task[]
  /** Ответили на последнюю позицию. */
  onDone(): void
}

export function Practice({ tasks, onDone }: PracticeProps) {
  const { t } = useI18n()
  const [at, setAt] = useState(0)
  const [chosen, setChosen] = useState<number | null>(null)
  const [played, setPlayed] = useState<string | null>(null)
  const task = tasks[at]!
  const answer = chosen === null ? null : task.answers[chosen]!
  const base = useMemo(() => framesOf(task.setup)[0]!, [task.setup])
  const frames = useMemo(() => framesOf(task.setup, played ?? answer?.point), [task.setup, played, answer])
  const letters = useMemo(
    () => Object.fromEntries(task.answers.map(({ point }, i) => [point, LETTERS[i]!])),
    [task],
  )
  const choose = (index: number, coord?: string) => {
    setChosen(index)
    setPlayed(coord ?? null)
    if (at + 1 === tasks.length) onDone()
  }
  const pick = (point: string) => {
    const found = findAnswer(base, task.answers, point)
    if (found >= 0) choose(found, nameOf(point))
  }
  const next = () => {
    setAt((at + 1) % tasks.length)
    setChosen(null)
    setPlayed(null)
  }
  return (
    <div className={styles['row']}>
      <LessonBoard
        frames={frames}
        at={answer ? 1 : 0}
        setup={task.setup}
        label={t(task.ask)}
        letters={letters}
        isAsked={!answer}
        onPick={pick}
        aim={(name) => (findAnswer(base, task.answers, toPoint(name)) < 0 ? null : turnAfter(task.setup))}
        {...(answer && { verdict: VERDICTS[answer.grade] })}
      />
      <div className={styles['practice']}>
        <StepStones
          label={t('Позиция {k} из {n}', { k: at + 1, n: tasks.length })}
          at={at}
          count={tasks.length}
        />
        <h4>{t(task.ask)}</h4>
        <Answers task={task} chosen={chosen} onChoose={(idx) => choose(idx)} />
        {answer ? (
          <Button variant="primary" onClick={next}>
            {at + 1 < tasks.length ? t('Дальше') : t('Начать заново')}
          </Button>
        ) : (
          <p>{t('Нажмите на букву на доске или в списке. После ответа можно посмотреть и другие ходы.')}</p>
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
const Answers = ({ task, chosen, onChoose }: AnswersProps) => {
  const { t } = useI18n()
  const grades: Record<Grade, string> = { good: t('Хорошо'), fine: t('Можно'), weak: t('Слабее') }
  return (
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
              <span>
                {t('Пойти на {l}', { l: LETTERS[i] })} <small>{point}</small>
              </span>
            ) : (
              <span>
                <strong>
                  {point}. {grades[grade]}
                </strong>{' '}
                <small>{t(cost)}</small>
                {i === chosen && <em>{t(why)}</em>}
              </span>
            )}
          </button>
        </li>
      ))}
    </ul>
  )
}
