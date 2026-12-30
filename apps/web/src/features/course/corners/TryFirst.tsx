// Шаг 1: ответ до объяснения. Верного и неверного нет, свой ход сравнивают с разбором.
import { type Translator, useI18n } from '@tropa/i18n'
import { NoteBox } from '@tropa/ui'
import { useMemo, useState } from 'react'
import { LessonBoard } from '../FigureBoard.tsx'
import { framesOf, nameOf, turnAfter } from '../positions.ts'
import { Around } from './End.tsx'
import { Foot } from './Foot.tsx'
import { canPlay, cornerView, judge, type LineLesson, type Part } from './line.ts'
import styles from './corners.module.css'

const VIEW = cornerView(0)

function reply({ t }: Translator, part: Part, p: string): string {
  const verdict = judge(part, 1, p)
  if (verdict === 'right') return t('{p}: так и ответим. Сейчас увидите, что будет дальше.', { p })
  if (verdict === 'wrong') return t('Запомните свой ход, {p}. В разборе будет другой, сравните их.', { p })
  const name = t(verdict.title)
  return t('{p}: так тоже играют, это «{name}». Мы выучим другой ход, а этот тоже разберём.', { p, name })
}

export function TryFirst({ lesson, onDone }: { lesson: LineLesson; onDone(): void }) {
  const translator = useI18n()
  const { t } = translator
  const [point, setPoint] = useState<string>()
  const part = lesson.parts[0]!
  const setup = `${part.setup} ${part.moves[0]!.point}`
  const frames = useMemo(() => framesOf(setup, point), [setup, point])
  return (
    <div className={styles['row']}>
      <LessonBoard
        frames={frames}
        at={point ? 1 : 0}
        setup={setup}
        shown={VIEW}
        label={t('Доска занятия')}
        isAsked={!point}
        aim={(name) => (!point && canPlay(setup, name) ? turnAfter(setup) : null)}
        onPick={(picked) => {
          const name = nameOf(picked)
          if (!point && canPlay(setup, name)) setPoint(name)
        }}
      />
      <div className={styles['side']}>
        <div className={styles['content']}>
          <h3>{t(lesson.ask)}</h3>
          {point ? (
            <NoteBox role="status">{reply(translator, part, point)}</NoteBox>
          ) : (
            <>
              <p>{t('Нажмите на доску.')}</p>
              <Around part={part} />
              <p className={styles['hint']}>{t(lesson.lead)}</p>
            </>
          )}
        </div>
      </div>
      <Foot onNext={point ? onDone : undefined} />
    </div>
  )
}
