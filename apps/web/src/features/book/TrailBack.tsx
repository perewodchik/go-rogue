import { useI18n } from '@tropa/i18n'
import { cx, Icon } from '@tropa/ui'
import { formatRoute, hrefOf, returnToTrail, usePlace } from '../../nav/index.ts'
import styles from './Book.module.css'

/** Пришли в книгу с тропы: дорога обратно видна на каждой странице, сколько бы ни листали. */
export function TrailBack({ className }: { className?: string | undefined }) {
  const { t } = useI18n()
  const trail = usePlace((place) => place.trail)
  if (!trail) return null
  return (
    <a
      className={cx(styles['trail'], className)}
      href={hrefOf(formatRoute(trail))}
      onClick={(event) => {
        if (event.ctrlKey || event.metaKey || event.shiftKey) return
        event.preventDefault()
        returnToTrail()
      }}
    >
      <Icon name="trail" />
      <span>{t('На тропу')}</span>
    </a>
  )
}
