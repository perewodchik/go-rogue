// Разбор: формы по очереди. У каждой видно, что будет, если первым пойдёт соперник или сама группа.
import { useI18n } from '@tropa/i18n'
import { useMemo, useState } from 'react'
import { Walk } from '../corners/Explore.tsx'
import { Foot } from '../corners/Foot.tsx'
import { LessonBoard } from '../FigureBoard.tsx'
import { framesOf } from '../positions.ts'
import { boardOf, type Look, movesOn, positionOf, statusOf, viewOf } from './shape.ts'
import { useWords } from './words.ts'
import styles from '../corners/corners.module.css'

export interface Slide {
  look: Look
  title: string
  text: string
  line?: 'foe' | 'own'
  /** Назвать ответ рядом с названием. */
  isNamed?: boolean
}
export function Slides({ list, onDone }: { list: Slide[]; onDone(): void }) {
  const [at, setAt] = useState(0)
  const next = at + 1 < list.length ? () => setAt(at + 1) : onDone
  return <SlideView key={at} slide={list[at]!} at={at} count={list.length} onNext={next} />
}

interface SlideViewProps {
  slide: Slide
  at: number
  count: number
  onNext(): void
}
function SlideView({ slide, at: number, count, onNext }: SlideViewProps) {
  const { t } = useI18n()
  const words = useWords()
  const { look, title, text, line, isNamed } = slide
  const { setup, frames } = useMemo(() => {
    const { foeLine, ownLine } = positionOf(look)
    const setup = boardOf(look, line ?? 'foe')
    const moves = line ? movesOn(look, line === 'foe' ? foeLine : ownLine) : ''
    return { setup, frames: framesOf(setup, moves) }
  }, [look, line])
  const view = useMemo(() => viewOf(look), [look])
  const last = frames.length - 1
  const [at, setAt] = useState(0)
  const [isSeen, setSeen] = useState(last === 0)
  const step = (to: number) => {
    setAt(to)
    if (to === last) setSeen(true)
  }
  const isBlack = (look.color ?? 'B') === 'B'
  const first = (line === 'own') === isBlack ? t('Первыми ходят чёрные.') : t('Первыми ходят белые.')
  return (
    <div className={styles['row']}>
      <LessonBoard frames={frames} at={at} setup={setup} shown={view} label={t(title)} />
      <div className={styles['side']}>
        <div className={styles['content']}>
          <p className={styles['count']}>{t('{k} из {n}', { k: number + 1, n: count })}</p>
          <div className={styles['speech']}>
            <h3>
              {t(title)}
              {isNamed && `: ${words.status(statusOf(look))}`}
            </h3>
            {last > 0 && <p>{first}</p>}
            <p>{t(text)}</p>
          </div>
        </div>
        {last > 0 && <Walk at={at} first={0} last={last} onStep={step} />}
      </div>
      <Foot onNext={isSeen ? onNext : undefined} />
    </div>
  )
}
