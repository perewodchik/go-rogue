import type { Topic } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { rungNames, skillOf, useSaved } from '../../model/index.ts'
import { TopicRank } from './NamedTopic.tsx'
import styles from './lesson.module.css'

export interface MixRow {
  topic: Topic
  clean: number
  asked: number
  /** Ступень до смеси. */
  was: number | undefined
}

/** Итог смеси по темам. */
export function MixSummary({ rows, onRead }: { rows: MixRow[]; onRead(topic: string): void }) {
  const { t, phrase } = useI18n()
  const state = useSaved()
  const said = ({ topic, clean, asked, was = 0 }: MixRow): string => {
    const { level } = skillOf(state, topic, Date.now())
    if (level > was) return t('Новая ступень: {s}', { s: phrase(rungNames[level - 1]) })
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
          <TopicRank topic={row.topic} from={row.was} />
        </li>
      ))}
    </ul>
  )
}
