import type { Topic } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { cx } from '@tropa/ui'
import type { ReactNode } from 'react'
import { skillOf, useSaved } from '../../model/index.ts'
import styles from './lesson.module.css'

interface ToldProps {
  topic: Topic
  /** На телефоне без слова «Тема»: с длинной темой строка не помещается. */
  brief?: boolean
  children?: ReactNode
}
function Told({ topic, brief, children }: ToldProps) {
  const { t } = useI18n()
  return (
    <div className={cx(styles['told'], brief && styles['brief'])}>
      <p>
        <small>{t('Тема')}</small>
        <b>{t(topic.title)}</b>
      </p>
      {children}
    </div>
  )
}

/** После ответа в смеси: какая это была тема и где о ней прочитать. */
export function NamedTopic({ topic, onRead }: { topic: Topic; onRead?: () => void }) {
  const { t } = useI18n()
  return (
    <Told topic={topic} brief>
      {onRead && (
        <button type="button" className={styles['read']} onClick={onRead}>
          {t('Страница учебника')}
        </button>
      )}
    </Told>
  )
}
/** Тема занятия и сколько в ней решено. */
export function CountedTopic({ topic, brief }: { topic: Topic; brief?: boolean }) {
  const { t } = useI18n()
  const { tasks, solved } = skillOf(useSaved(), topic)
  return (
    <Told topic={topic} brief={brief}>
      {tasks.length > 0 && (
        <span className={styles['count']}>{t('Решено {k} из {n}', { k: solved, n: tasks.length })}</span>
      )}
    </Told>
  )
}
