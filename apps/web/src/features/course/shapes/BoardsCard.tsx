// Занятие 8: три правила, две формы «на потом» и доски, где ищут группу, которой нужен ход.
import { useI18n } from '@tropa/i18n'
import { useMemo, useState } from 'react'
import { Foot } from '../corners/Foot.tsx'
import { Frame, type Step } from '../corners/Frame.tsx'
import type { CardProps } from '../corners/LineCard.tsx'
import { cornerView } from '../corners/line.ts'
import { LessonBoard } from '../FigureBoard.tsx'
import { framesOf } from '../positions.ts'
import { BoardAsk } from './BoardAsk.tsx'
import type { BoardsLesson, Point } from './lesson.ts'
import { boardOf, setupOf, viewOf } from './shape.ts'
import { Series } from './ShapeCard.tsx'
import styles from '../corners/corners.module.css'

export function BoardsCard({ title, lesson, onPassed, onNext }: CardProps<BoardsLesson>) {
  const { points, boards, sources } = lesson
  const finish = () => {
    onPassed()
    onNext()
  }
  const steps: Step[] = [
    {
      title: 'Три правила',
      about: 'И две формы, которые пока достаточно узнавать.',
      claims: points.map(({ title, proof }) => ({ name: title, proof })),
      show: (next) => <Points points={points} onDone={next} />,
    },
    {
      title: 'Найдите, где нужен ход',
      about: 'Групп несколько, а ход один. Группы под буквами.',
      show: () => (
        <Series list={boards} onDone={finish}>
          {(board, count, onNext) => <BoardAsk {...{ board, count, onNext }} />}
        </Series>
      ),
    },
  ]
  return <Frame {...{ title, steps, sources }} count="search" />
}

function Points({ points, onDone }: { points: Point[]; onDone(): void }) {
  const { t } = useI18n()
  const [at, setAt] = useState(0)
  const { title, text, look, stones } = points[at]!
  const setup = useMemo(
    () => (look ? boardOf(look, 'foe') : setupOf(stones.black.split(' '), stones.white.split(' '), 'W')),
    [look, stones],
  )
  const frames = useMemo(() => framesOf(setup), [setup])
  const view = useMemo(() => (look ? viewOf(look) : cornerView(0)), [look])
  return (
    <div className={styles['row']}>
      <LessonBoard key={at} frames={frames} at={0} setup={setup} shown={view} label={t(title)} />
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
