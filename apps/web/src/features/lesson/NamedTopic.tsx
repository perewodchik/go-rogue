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
    <div className={cx(styles['told'], brief && styles['brief'])} data-topic>
      <p>
        <small>{t('Тема')}</small>
        <b>{t(topic.title)}</b>
      </p>
      {children}
    </div>
  )
}

/** Какая это была тема. В справочник отсюда не зовём: уйдёшь посреди занятия, и начинай его заново. */
export const NamedTopic = ({ topic }: { topic: Topic }) => <Told topic={topic} brief />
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
