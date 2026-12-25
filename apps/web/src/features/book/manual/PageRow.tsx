// Глава в оглавлении.
import { MiniBoard } from '@tropa/board'
import type { ManualPage } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { Icon } from '@tropa/ui'
import book from '../Book.module.css'
import { toPage } from '../links.ts'
import styles from './PageRow.module.css'

interface RowProps {
  page: ManualPage
  from: string | undefined
  isRead: boolean
  isHere: boolean
}
/** Страница в оглавлении: рисунок, название, отметка о прочитанном. */
export function PageRow({ page, from, isRead, isHere }: RowProps) {
  const { t } = useI18n()
  const picture = page.steps.find((step) => step.diagram)?.diagram
  return (
    <a className={styles['row']} {...toPage(page.id)} aria-current={isHere || undefined}>
      <i className={styles['thumb']}>
        {picture ? (
          <MiniBoard position={picture} size={40} className={styles['board']} />
        ) : (
          <Icon name="lesson" />
        )}
      </i>
      <span>
        <b>{t(page.title)}</b>
        {from && <small>{t('для {k}', { k: t(from) })}</small>}
      </span>
      {isRead && (
        <em title={t('Прочитано')}>
          <Icon name="tick" />
          <span className={book['hidden']}>{t('Прочитано')}</span>
        </em>
      )}
    </a>
  )
}
