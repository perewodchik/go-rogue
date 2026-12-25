import { useI18n } from '@tropa/i18n'
import { cx, Icon } from '@tropa/ui'
import { flipFrom, type Turn } from './flip.ts'
import styles from './Spread.module.css'

/** Стрелка посередине наружного края страницы. Лист летит под ней, сама она стоит на месте. */
export function EdgeArrow({ by, turn }: { by: 1 | -1; turn: Turn }) {
  const { t } = useI18n()
  const name = turn.name ?? (by > 0 ? t('Дальше') : t('Назад'))
  return (
    <button
      type="button"
      className={cx(styles['arrow'], by > 0 ? styles['onward'] : styles['back'])}
      aria-label={name}
      title={name}
      onClick={(event) => flipFrom(event.currentTarget, by, turn)}
      data-turn={by > 0 ? 'onward' : 'back'}
    >
      <Icon name={by > 0 ? 'stepForward' : 'stepBack'} />
    </button>
  )
}
