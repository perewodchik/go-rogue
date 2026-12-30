// Шаги 4 и 5: позиция и варианты ответа под буквами.
// Дальше пускает только хороший ход, после него доска закрыта.
import { type Translator, useI18n } from '@tropa/i18n'
import { NoteBox } from '@tropa/ui'
import { useMemo, useState } from 'react'
import { LessonBoard } from '../FigureBoard.tsx'
import { framesOf, nameOf, turnAfter } from '../positions.ts'
import { Foot } from './Foot.tsx'
import { type Answer, cornerView, gradeOf, optionsOf, type Question } from './line.ts'
import styles from './corners.module.css'

const VIEW = cornerView(0)
const VERDICTS = { good: 'good', fine: 'last', weak: 'cross' } as const
const TONES = { good: 'ok', fine: 'plain', weak: 'bad' } as const

interface QuestionsProps {
  list: Question[]
  /** Показать всю доску, а не угол. */
  isWhole?: boolean
  onDone(): void
}
export function Questions({ list, isWhole = false, onDone }: QuestionsProps) {
  const { t } = useI18n()
  const [at, setAt] = useState(0)
  const isLast = at + 1 === list.length
  const question = list[at]!
  return (
    <Ask
      key={at}
      question={question}
      title={t(question.title)}
      count={t('{k} из {n}', { k: at + 1, n: list.length })}
      isWhole={isWhole}
      onNext={isLast ? onDone : () => setAt(at + 1)}
    />
  )
}

interface AskProps {
  question: Question
  title: string
  count: string
  isWhole: boolean
  /** isClean: хороший ход нашли с первого раза. */
  onNext(isClean: boolean): void
}
export function Ask({ question, title, count, isWhole, onNext }: AskProps) {
  const { t } = useI18n()
  const { setup, ask, answers } = question
  const [tries, setTries] = useState<string[]>([])
  const point = tries.at(-1)
  const answerTo = (name?: string) => answers.find(({ points }) => name && points.split(' ').includes(name))
  const answer = answerTo(point)
  const isSolved = !!answer && gradeOf(answer) === 'good'
  const frames = useMemo(() => framesOf(setup, point), [setup, point])
  const options = useMemo(() => optionsOf(question), [question])
  const pick = (name: string) => {
    if (!isSolved && name !== point && answerTo(name)) setTries([...tries, name])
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
        {...(answer && { verdict: VERDICTS[gradeOf(answer)] })}
      />
      <div className={styles['side']}>
        <div className={styles['content']}>
          <p className={styles['count']}>{count}</p>
          <h3>{title}</h3>
          <p>{t(ask)}</p>
          {!isSolved && (
            <div className={styles['options']} role="group" aria-label={t('Варианты ответа')}>
              {Object.entries(options).map(([name, letter]) => (
                <button key={name} type="button" aria-pressed={name === point} onClick={() => pick(name)}>
                  <b>{letter}</b> {name}
                </button>
              ))}
            </div>
          )}
          {point && answer && <Reply point={point} answer={answer} />}
        </div>
      </div>
      <Foot onNext={isSolved ? () => onNext(tries.length === 1) : undefined} />
    </div>
  )
}

function Reply({ point, answer }: { point: string; answer: Answer }) {
  const translator = useI18n()
  return (
    <NoteBox tone={TONES[gradeOf(answer)]} role="status">
      <b>
        {point}. {costOf(translator, answer)}.
      </b>{' '}
      {translator.t(answer.why)}
    </NoteBox>
  )
}

function costOf({ t, num }: Translator, answer: Answer): string {
  const { loss: n, points } = answer
  if (gradeOf(answer) === 'good') return points.includes(' ') ? t('Хороший ход') : t('Лучший ход')
  return t('Теряет примерно {k} очко|Теряет примерно {k} очка|Теряет примерно {k} очков', { n, k: num(n) })
}
