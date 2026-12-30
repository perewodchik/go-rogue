// Вся доска, несколько групп: где нужен ход. После верного ответа доска показывает ход, который решает дело.
import { useI18n } from '@tropa/i18n'
import { NoteBox } from '@tropa/ui'
import { useMemo, useState } from 'react'
import { Foot } from '../corners/Foot.tsx'
import { LessonBoard } from '../FigureBoard.tsx'
import { framesOf, nameOf } from '../positions.ts'
import { keyMove, letterOf, lettersOn, wholeSetup } from './board.ts'
import type { WholeBoard } from './lesson.ts'
import { statusOf } from './shape.ts'
import { useWords } from './words.ts'
import styles from '../corners/corners.module.css'

interface BoardAskProps {
  board: WholeBoard
  count: string
  onNext(): void
}
export function BoardAsk({ board, count, onNext }: BoardAskProps) {
  const { t } = useI18n()
  const best = keyMove(board)
  // Ответ «никакой» идёт последним, его номер равен числу групп.
  const none = board.groups.length
  const right = board.answer ?? none
  const [said, setSaid] = useState<number>()
  const isSolved = said === right
  const setup = useMemo(() => wholeSetup(board), [board])
  const frames = useMemo(() => framesOf(setup, best), [setup, best])
  const letters = useMemo(() => lettersOn(board), [board])
  const title = board.color === 'B' ? t('Ход чёрных') : t('Ход белых')
  const pick = (name: string) => {
    const group = Object.keys(letters).indexOf(name)
    if (!isSolved && group >= 0) setSaid(group)
  }
  return (
    <div className={styles['row']}>
      <LessonBoard
        frames={frames}
        at={isSolved ? frames.length - 1 : 0}
        setup={setup}
        label={title}
        isAsked={!isSolved}
        letters={letters}
        onPick={(point) => pick(nameOf(point))}
      />
      <div className={styles['side']}>
        <div className={styles['content']}>
          <p className={styles['count']}>{count}</p>
          <h3>{title}</h3>
          <p>{t('Какой группе нужен ход? Если никакой, скажите об этом.')}</p>
          {!isSolved && (
            <div className={styles['options']} role="group" aria-label={t('Варианты ответа')}>
              {[...board.groups.keys(), none].map((group) => (
                <button
                  key={group}
                  type="button"
                  aria-pressed={group === said}
                  onClick={() => setSaid(group)}
                >
                  {group === none ? t('Никакой') : letterOf(group)}
                </button>
              ))}
            </div>
          )}
          {said !== undefined && <Reply {...{ board, said, right, best }} />}
        </div>
      </div>
      <Foot onNext={isSolved ? onNext : undefined} />
    </div>
  )
}

function Reply({
  board,
  said,
  right,
  best,
}: Record<'said' | 'right', number> & { board: WholeBoard; best: string }) {
  const { t } = useI18n()
  const words = useWords()
  if (said === right)
    return (
      <NoteBox tone="ok" role="status">
        <b>{best ? t('Верно, ход {p}.', { p: best }) : t('Верно, здесь всё решено.')}</b> {t(board.why)}
      </NoteBox>
    )
  const look = board.groups[said]
  return (
    <NoteBox tone="bad" role="status">
      {look
        ? t('Нет. Группа {g}: {s}. Поищите дальше.', { g: letterOf(said), s: words.status(statusOf(look)) })
        : t('Нет. Судьбу одной из групп здесь решает очередь хода.')}
    </NoteBox>
  )
}
