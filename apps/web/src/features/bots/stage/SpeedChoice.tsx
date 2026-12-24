import { useI18n } from '@tropa/i18n'
import { Segmented } from '@tropa/ui'
import type { Arena } from '../core/arena.ts'
import { useArenaState } from '../use-arena.ts'
import styles from './controls.module.css'

export function SpeedChoice({ arena }: { arena: Arena }) {
  const { t } = useI18n()
  const { speed } = useArenaState(arena)
  return (
    <div className={styles['row']}>
      <span>{t('Скорость')}</span>
      <Segmented
        label={t('Скорость')}
        width="fill"
        value={speed}
        onChange={arena.setSpeed}
        options={[
          { value: 'slow', label: t('Медленно') },
          { value: 'normal', label: t('Обычно') },
          { value: 'fast', label: t('Быстро'), title: t('Без показа ходов') },
        ]}
      />
    </div>
  )
}
