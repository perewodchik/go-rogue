import { useI18n } from '@tropa/i18n'
import { cx, Icon } from '@tropa/ui'
import { formatRoute, hrefOf, returnToTrail, usePlace } from '../../nav/index.ts'
import styles from './Book.module.css'

interface TrailBackProps {
  className?: string | undefined
  /** На телефоне за чтением нет меню, поэтому там кнопка есть, откуда бы ни пришли. */
  always?: boolean
}
/** Пришли в книгу с тропы: дорога обратно видна на каждой странице, сколько бы ни листали. */
export function TrailBack({ className, always }: TrailBackProps) {
  const { t } = useI18n()
  const trail = usePlace((place) => place.trail)
  if (!trail && !always) return null
  return (
    <a
      className={cx(styles['trail'], !trail && styles['phone'], className)}
      href={hrefOf(formatRoute(trail ?? { screen: 'trail' }))}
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
