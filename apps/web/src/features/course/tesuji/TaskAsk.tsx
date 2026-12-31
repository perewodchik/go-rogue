// «Найдите ход»: позицию доигрывают на доске, соперник отвечает лучшим ходом.
import { useI18n } from '@tropa/i18n'
import { Button, NoteBox } from '@tropa/ui'
import { useMemo } from 'react'
import { Foot } from '../corners/Foot.tsx'
import { LessonBoard } from '../FigureBoard.tsx'
import { useTree } from '../shapes/use-play.ts'
import { type Aim, boardOf, type Look, marksOf, movesOn, positionOf, toTree, viewOf } from './table.ts'
import styles from '../corners/corners.module.css'

const ASKS: Record<Aim, string> = {
  catch: 'Поймайте отмеченные камни.',
  save: 'Спасите отмеченные камни.',
  join: 'Свяжите отмеченные камни.',
  form: 'Найдите ход хорошей формы. Последний ход соперника отмечен.',
}

interface TaskAskProps {
  look: Look
  /** Нет: скажем, чего добиваться. */
  text?: string
  why: string
  count?: string
  /** isClean: решили без ошибок. */
  onNext(isClean: boolean): void
}
export function TaskAsk({ look, text, why, count, onNext }: TaskAskProps) {
  const { t } = useI18n()
  const setup = useMemo(() => boardOf(look), [look])
  const { outcome, isMine, isStart, isClean, ...play } = useTree({
    setup,
    turns: positionOf(look).turns,
    toTree: (point) => toTree(look, point),
    toBoard: (point) => movesOn(look, point),
  })
  const view = useMemo(() => viewOf(look), [look])
  const signs = useMemo(() => marksOf(look), [look])
  const title = play.color === 'B' ? t('Вы играете чёрными') : t('Вы играете белыми')
  const { aim } = positionOf(look)
  const isWon = outcome === 'won'
  return (
    <div className={styles['row']}>
      <LessonBoard
        frames={play.frames}
        at={play.frames.length - 1}
        setup={setup}
        shown={view}
        signs={signs}
        label={title}
        isAsked={!isWon}
        onPick={play.pick}
        aim={(name) => (play.canPlay(name) ? play.color : null)}
      />
      <div className={styles['side']}>
        <div className={styles['content']}>
          {count && <p className={styles['count']}>{count}</p>}
          <h3>{title}</h3>
          <p>{t(text ?? ASKS[aim])}</p>
          {outcome === 'play' && !isStart && (
            <p role="status">{isMine ? t('Ваш ход.') : t('Соперник отвечает…')}</p>
          )}
          {isWon && (
            <NoteBox tone="ok" role="status">
              <b>{t('Верно.')}</b> {t(why)}
            </NoteBox>
          )}
          {outcome === 'lost' && (
            <NoteBox tone="bad" role="status">
              {aim === 'form'
                ? t('Этот ход заметно хуже. Подумайте, какая форма получится из ваших камней.')
                : t('Так не выйдет. Посмотрите на ответ соперника и попробуйте другой ход.')}
            </NoteBox>
          )}
        </div>
        {outcome === 'lost' && <Button onClick={play.again}>{t('Попробовать ещё раз')}</Button>}
      </div>
      <Foot onNext={isWon ? () => onNext(isClean) : undefined} />
    </div>
  )
}
