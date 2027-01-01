// Разбор: приёмы по очереди, к каждому ходу свои слова.
import type { View } from '@tropa/board'
import { useI18n } from '@tropa/i18n'
import { useMemo, useState } from 'react'
import { Walk } from '../corners/Explore.tsx'
import { Foot } from '../corners/Foot.tsx'
import { LessonBoard } from '../FigureBoard.tsx'
import { framesOf } from '../positions.ts'
import type { Trick } from './lesson.ts'
import { boardOf, marksOf, movesOn, positionOf, viewOf } from './table.ts'
import styles from '../corners/corners.module.css'

export function TrickSlide({ trick, count, onNext }: { trick: Trick; count: string; onNext(): void }) {
  const [setup, line, view, signs] = useMemo(
    () => [boardOf(trick), movesOn(trick, positionOf(trick).line), viewOf(trick), marksOf(trick)],
    [trick],
  )
  return <LineSlide {...trick} {...{ setup, line, view, signs, count, onNext }} />
}

interface LineSlideProps {
  /** Сколько линий на доске. Нет: 19. */
  size?: number
  title: string
  setup: string
  line: string
  /** Слова к начальной позиции и к каждому ходу. */
  steps: string[]
  signs: string[]
  /** Нет: вся доска. */
  view?: View
  count: string
  onNext(): void
}
export function LineSlide({
  size = 19,
  title,
  setup,
  line,
  steps,
  signs,
  view,
  count,
  onNext,
}: LineSlideProps) {
  const { t } = useI18n()
  const frames = useMemo(() => framesOf(setup, line, size), [setup, line, size])
  const last = frames.length - 1
  const [at, setAt] = useState(0)
  const [isSeen, setSeen] = useState(false)
  const step = (to: number) => {
    setAt(to)
    if (to === last) setSeen(true)
  }
  return (
    <div className={styles['row']}>
      <LessonBoard {...{ size, frames, at, setup, signs }} {...(view && { shown: view })} label={t(title)} />
      <div className={styles['side']}>
        <div className={styles['content']}>
          <p className={styles['count']}>{count}</p>
          <div className={styles['speech']} role="status">
            <h3>{t(title)}</h3>
            <p>{t(steps[at]!)}</p>
          </div>
        </div>
        <Walk at={at} first={0} last={last} onStep={step} />
      </div>
      <Foot onNext={isSeen ? onNext : undefined} />
    </div>
  )
}
