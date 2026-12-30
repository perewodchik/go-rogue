// Шаг 1: ответ до объяснения. Верного и неверного нет, свой ход сравнивают с разбором.
import { Button, NoteBox } from '@tropa/ui'
import { useMemo, useState } from 'react'
import { LessonBoard } from '../FigureBoard.tsx'
import { framesOf, nameOf, turnAfter } from '../positions.ts'
import { canPlay, cornerView, judge, type LineLesson } from './line.ts'
import styles from './CornersDraft.module.css'

const VIEW = cornerView(0)

function reply(lesson: LineLesson, point: string): string {
  const verdict = judge(lesson, 1, point)
  if (verdict === 'right') return `${point}: так и ответим. Сейчас увидите, что будет дальше.`
  if (verdict === 'wrong') return `Запомните свой ход, ${point}. В разборе будет другой, сравните их.`
  return `${point}: так тоже играют, это «${verdict.title}». Мы выучим другой ход, а этот тоже разберём.`
}

export function TryFirst({ lesson, onDone }: { lesson: LineLesson; onDone(): void }) {
  const [point, setPoint] = useState<string>()
  const setup = `${lesson.setup} ${lesson.moves[0]!.point}`
  const frames = useMemo(() => framesOf(setup, point), [setup, point])
  return (
    <div className={styles['row']}>
      <LessonBoard
        frames={frames}
        at={point ? 1 : 0}
        setup={setup}
        shown={VIEW}
        label="Чёрные подошли к вашему углу"
        isAsked={!point}
        aim={(name) => (!point && canPlay(setup, name) ? turnAfter(setup) : null)}
        onPick={(picked) => {
          const name = nameOf(picked)
          if (!point && canPlay(setup, name)) setPoint(name)
        }}
      />
      <div className={styles['side']}>
        <div className={styles['content']}>
          <h3>Вы играете белыми. К вашему углу подошли. Куда пойдёте?</h3>
          {point ? (
            <NoteBox role="status">{reply(lesson, point)}</NoteBox>
          ) : (
            <>
              <p>Нажмите на доску.</p>
              <p className={styles['hint']}>{lesson.lead}</p>
            </>
          )}
        </div>
        {point && (
          <Button variant="primary" onClick={onDone}>
            Далее
          </Button>
        )}
      </div>
    </div>
  )
}
