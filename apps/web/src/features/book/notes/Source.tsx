import { useI18n } from '@tropa/i18n'
import styles from './Note.module.css'

/** По какой статье написано. Спрятано, пока не спросят. */
export function Source({ page }: { page: string }) {
  const { t } = useI18n()
  const SLOT = '\u0001'
  const [before, after] = t('По статье {a}, Sensei’s Library', { a: SLOT }).split(SLOT)
  return (
    <details className={styles['source']}>
      <summary>{t('Источник')}</summary>
      <p>
        {before}
        <a href={`https://senseis.xmp.net/?${encodeURI(page)}`} target="_blank" rel="noopener">
          {page}
        </a>
        {after}
      </p>
    </details>
  )
}
