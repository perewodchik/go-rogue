import { useI18n } from '@tropa/i18n'
import { Button, Confirm } from '@tropa/ui'
import { useState } from 'react'
import type { Arena } from '../core/arena.ts'
import { clearLedger } from '../core/ledger.ts'
import styles from './CrossTable.module.css'

/** Стирает все партии ботов. Прогресс игрока лежит отдельно и не меняется. */
export function Reset({ arena, onReset }: { arena: Arena; onReset(): void }) {
  const { t } = useI18n()
  const [isAsking, setAsking] = useState(false)
  const reset = () => {
    arena.stop()
    clearLedger()
    onReset()
  }
  return (
    <div className={styles['reset']}>
      {isAsking ? (
        <Confirm
          title={t('Начать счёт заново?')}
          text={t('Все партии ботов сотрутся. Ваш прогресс и ваши партии останутся.')}
          yes={t('Стереть партии')}
          no={t('Отмена')}
          onYes={reset}
          onNo={() => setAsking(false)}
        />
      ) : (
        <Button onClick={() => setAsking(true)}>{t('Начать счёт заново')}</Button>
      )}
    </div>
  )
}
