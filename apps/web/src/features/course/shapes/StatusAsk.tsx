// Позиция и вопрос «Что с группой?». Дальше пускает только верный ответ, после него доска показывает почему.
import { useI18n } from '@tropa/i18n'
import { Button, NoteBox } from '@tropa/ui'
import { useMemo, useState } from 'react'
import { Foot } from '../corners/Foot.tsx'
import { LessonBoard } from '../FigureBoard.tsx'
import { framesOf } from '../positions.ts'
import type { Quiz } from './lesson.ts'
import { boardOf, type Look, reasonOf, type Status, statusOf, viewOf } from './shape.ts'
import { StatusChoice } from './StatusChoice.tsx'
import { useWords } from './words.ts'
import styles from '../corners/corners.module.css'

interface StatusAskProps {
  quiz: Quiz
  count: string
  /** Похожая позиция, с которой сравнивают, и что в ней изменили. */
  pair?: { before: string; change: string }
  /** isClean: ответили верно с первого раза. */
  onNext(isClean: boolean): void
}
export function StatusAsk({ quiz, count, pair, onNext }: StatusAskProps) {
  const { t } = useI18n()
  const words = useWords()
  const [tries, setTries] = useState<Status[]>([])
  const [isBefore, setBefore] = useState(false)
  const right = statusOf(quiz)
  const said = tries.at(-1)
  const isSolved = said === right
  const look = pair && isBefore ? { ...quiz, position: pair.before } : quiz
  const title = quiz.color === 'W' ? t('Что с белыми?') : t('Что с чёрными?')
  return (
    <div className={styles['row']}>
      <ShapeBoard look={look} label={title} isShown={isSolved && !isBefore} />
      <div className={styles['side']}>
        <div className={styles['content']}>
          <p className={styles['count']}>{count}</p>
          <h3>{title}</h3>
          {pair && (
            <p>
              {t('Было: {s}.', { s: words.status(statusOf({ position: pair.before })) })} {t(pair.change)}
            </p>
          )}
          {!isSolved && <StatusChoice said={said} onSay={(status) => setTries([...tries, status])} />}
          {said && <Reply {...{ quiz, said }} />}
        </div>
        {pair && <Toggle {...{ isBefore, setBefore }} />}
      </div>
      <Foot onNext={isSolved ? () => onNext(tries.length === 1) : undefined} />
    </div>
  )
}

function Reply({ quiz, said }: { quiz: Quiz; said: Status }) {
  const { t } = useI18n()
  const words = useWords()
  const isRight = said === statusOf(quiz)
  const { who, line } = reasonOf(quiz)
  return (
    <NoteBox tone={isRight ? 'ok' : 'bad'} role="status">
      {isRight ? (
        <>
          <b>{t('Верно: {s}.', { s: words.status(said) })}</b> {t(quiz.why)}{' '}
          {line && words.line(quiz, who, line)}
        </>
      ) : (
        words.wrong(said)
      )}
    </NoteBox>
  )
}

function Toggle({ isBefore, setBefore }: { isBefore: boolean; setBefore(is: boolean): void }) {
  const { t } = useI18n()
  return (
    <div className={styles['buttons']}>
      <Button disabled={isBefore} onClick={() => setBefore(true)}>
        {t('Как было')}
      </Button>
      <Button disabled={!isBefore} onClick={() => setBefore(false)}>
        {t('Как стало')}
      </Button>
    </div>
  )
}

/** Доска вопроса. isShown: видны ходы, которые объясняют ответ. */
export function ShapeBoard({ look, label, isShown }: { look: Look; label: string; isShown: boolean }) {
  const { position, color, turn } = look
  const { setup, frames, view } = useMemo(() => {
    const own = { position, ...(color && { color }), ...(turn && { turn }) }
    const { who, line } = reasonOf(own)
    const setup = boardOf(own, who)
    return { setup, frames: framesOf(setup, line), view: viewOf(own) }
  }, [position, color, turn])
  return (
    <LessonBoard
      key={position}
      frames={frames}
      at={isShown ? frames.length - 1 : 0}
      setup={setup}
      shown={view}
      label={label}
      isAsked={!isShown}
    />
  )
}
