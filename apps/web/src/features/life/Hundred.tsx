// Сотня задач таблицей. Нажали на номер: рядом видно задачу, кнопка открывает её. Сразу выбрана следующая.
// Заголовок сворачивает сотню: остаётся название и сколько решено.
import { MiniBoard } from '@tropa/board'
import type { LifeProblem } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { Button, Card, cx, Icon, Meter } from '@tropa/ui'
import { useId, useState } from 'react'
import { useSaved } from '../../model/index.ts'
import { open } from '../../nav/index.ts'
import { diagramOf } from './diagram.ts'
import { GapCell, GapTip, useGap } from './Gaps.tsx'
import styles from './Hundred.module.css'
import { isSolved, type LifeSet, nextLife, rangeOf, slotsOf, solvedIn } from './sets.ts'
import { useFold } from './use-fold.ts'
import { goalText } from './words.ts'

export function Hundred({ set }: { set: LifeSet }) {
  const { t } = useI18n()
  const state = useSaved()
  const [picked, setPicked] = useState<LifeProblem | null>(null)
  const { shown, setShown } = useGap()
  const { canFold, isOpen, toggle } = useFold(set)
  const body = useId()
  const range = rangeOf(set)
  const slots = slotsOf(set)
  const next = nextLife(state, set[0]!.book, range.a - 1)
  const current = picked ?? (next && set.includes(next) ? next : set[0]!)
  const solved = solvedIn(state, set)
  const start = () => {
    // Вернутся к списку уже после задачи: пусть там снова ждёт следующая.
    setPicked(null)
    open({ kind: 'life', book: current.book, problem: current.n })
  }
  return (
    <Card className={cx(styles['hundred'], !isOpen && styles['closed'])}>
      <header>
        <h2>
          {canFold ? (
            <button type="button" aria-expanded={isOpen} aria-controls={body} onClick={toggle}>
              {t('Задачи {a}–{b}', range)}
              <Icon name="next" />
            </button>
          ) : (
            t('Задачи {a}–{b}', range)
          )}
        </h2>
        <span>{t('Решено {k} из {n}', { k: solved, n: set.length })}</span>
        <Meter className={styles['meter']} done={solved} of={set.length} />
      </header>
      <div id={body} className={styles['frame']} hidden={!isOpen}>
        <div className={styles['table']} role="radiogroup" aria-label={t('Задачи {a}–{b}', range)}>
          {slots.map(({ n, problem }) =>
            problem ? (
              <Cell
                key={n}
                problem={problem}
                name={`life-${range.a}`}
                isPicked={problem === current}
                onPick={setPicked}
              />
            ) : (
              <GapCell key={n} n={n} onShow={setShown} />
            ),
          )}
        </div>
        {shown !== null && <GapTip n={shown} at={shown - range.a} count={slots.length} />}
      </div>
      {isOpen && <Preview problem={current} onStart={start} />}
    </Card>
  )
}

interface CellProps {
  problem: LifeProblem
  /** Общее у клеток одной таблицы. */
  name: string
  isPicked: boolean
  onPick(problem: LifeProblem): void
}
function Cell({ problem, name, isPicked, onPick }: CellProps) {
  const { t } = useI18n()
  const isDone = isSolved(useSaved(), problem)
  const { n } = problem
  return (
    <label className={cx(isDone && styles['solved'])}>
      <input
        type="radio"
        name={name}
        aria-label={`${t('Задача {n}', { n })}, ${isDone ? t('решена') : t('не решена')}`}
        checked={isPicked}
        onChange={() => onPick(problem)}
      />
      {n}
    </label>
  )
}

function Preview({ problem, onStart }: { problem: LifeProblem; onStart(): void }) {
  const { t } = useI18n()
  return (
    <div className={styles['preview']}>
      <MiniBoard position={diagramOf(problem)} size={240} />
      <div>
        <b>{t('Задача {n}', { n: problem.n })}</b>
        <p>{goalText(problem)}</p>
        {problem.source && (
          <a href={problem.source} target="_blank" rel="noreferrer">
            Sensei’s Library
          </a>
        )}
      </div>
      <Button variant="primary" onClick={onStart}>
        {t('Решать')}
      </Button>
    </div>
  )
}
