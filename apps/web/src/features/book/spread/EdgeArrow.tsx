import { useI18n } from '@tropa/i18n'
import { cx, Icon } from '@tropa/ui'
import styles from './Spread.module.css'
import type { Turn } from './turn.ts'

/** Стрелка посередине наружного края страницы. */
export function EdgeArrow({ by, turn }: { by: 1 | -1; turn: Turn }) {
  const { t } = useI18n()
  const name = turn.name ?? (by > 0 ? t('Дальше') : t('Назад'))
  return (
    <button
      type="button"
      className={cx(styles['arrow'], by > 0 ? styles['onward'] : styles['back'])}
      aria-label={name}
      title={name}
      onClick={() => turn.go()}
      data-turn={by > 0 ? 'onward' : 'back'}
    >
      <Icon name={by > 0 ? 'stepForward' : 'stepBack'} />
    </button>
  )
}
