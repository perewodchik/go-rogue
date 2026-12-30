// Четыре ответа на вопрос «Что с группой?».
import { useI18n } from '@tropa/i18n'
import { type Status, STATUSES } from './shape.ts'
import { useWords } from './words.ts'
import styles from '../corners/corners.module.css'

export function StatusChoice({ said, onSay }: { said: Status | undefined; onSay(status: Status): void }) {
  const { t } = useI18n()
  const words = useWords()
  return (
    <div className={styles['options']} role="group" aria-label={t('Варианты ответа')}>
      {STATUSES.map((status) => (
        <button
          key={status}
          type="button"
          aria-pressed={status === said}
          onClick={() => status !== said && onSay(status)}
        >
          {words.answer(status)}
        </button>
      ))}
    </div>
  )
}
