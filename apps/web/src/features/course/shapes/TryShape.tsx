// Шаг 1: форма без объяснений. Ответ не проверяем, его сравнят с разбором.
import { useI18n } from '@tropa/i18n'
import { NoteBox } from '@tropa/ui'
import { useState } from 'react'
import { Foot } from '../corners/Foot.tsx'
import type { ShapeLesson } from './lesson.ts'
import { type Status, statusOf } from './shape.ts'
import { ShapeBoard } from './StatusAsk.tsx'
import { StatusChoice } from './StatusChoice.tsx'
import { useWords } from './words.ts'
import styles from '../corners/corners.module.css'

export function TryShape({ lesson, onDone }: { lesson: ShapeLesson; onDone(): void }) {
  const { t } = useI18n()
  const words = useWords()
  const [said, setSaid] = useState<Status>()
  const look = { position: lesson.forms[0]!.position }
  const right = statusOf(look)
  const title = t('Что с чёрными?')
  return (
    <div className={styles['row']}>
      <ShapeBoard look={look} label={title} isShown={false} />
      <div className={styles['side']}>
        <div className={styles['content']}>
          <h3>{title}</h3>
          <p>{t(lesson.lead)}</p>
          {said ? (
            <NoteBox role="status">
              {said === right
                ? t('Да, {s}. Сейчас увидите почему.', { s: words.status(right) })
                : t('На самом деле {s}. Сейчас увидите почему.', { s: words.status(right) })}
            </NoteBox>
          ) : (
            <StatusChoice said={said} onSay={setSaid} />
          )}
        </div>
      </div>
      <Foot onNext={said ? onDone : undefined} />
    </div>
  )
}
