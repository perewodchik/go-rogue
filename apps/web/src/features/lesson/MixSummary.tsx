import type { Topic } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import styles from './lesson.module.css'

export interface MixRow {
  topic: Topic
  clean: number
  asked: number
}

/** Итог смеси по темам. */
export function MixSummary({ rows, onRead }: { rows: MixRow[]; onRead(topic: string): void }) {
  const { t } = useI18n()
  const said = ({ clean, asked }: MixRow): string => {
    if (clean === asked) return ''
    return asked === 1 ? t('Не с первого раза') : t('{k} из {n} с первого раза', { k: clean, n: asked })
  }
  return (
    <ul className={styles['mixed']}>
      {rows.map((row) => (
        <li key={row.topic.id}>
          <button type="button" onClick={() => onRead(row.topic.id)}>
            <b>{t(row.topic.title)}</b>
            {said(row) && <small>{said(row)}</small>}
          </button>
        </li>
      ))}
    </ul>
  )
}
