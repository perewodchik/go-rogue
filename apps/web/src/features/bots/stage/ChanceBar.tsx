import { useI18n } from '@tropa/i18n'
import type { CSSProperties } from 'react'
import styles from './ChanceBar.module.css'

/** Полоска: слева шанс чёрных, остальное у белых. Оценку даёт тот, кто только что сходил. */
export function ChanceBar({ chance }: { chance: number }) {
  const { t } = useI18n()
  const percent = Math.round(chance * 100)
  return (
    <div
      className={styles['chance']}
      role="meter"
      aria-label={t('Шанс чёрных')}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      style={{ '--share': `${percent}%` } as CSSProperties}
    >
      <p>
        <span>{t('Шанс чёрных')}</span>
        <b>{percent}%</b>
      </p>
      <i />
    </div>
  )
}
