import type { Topic } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { Button, cx, Rank } from '@tropa/ui'
import type { ReactNode } from 'react'
import { rankOf, skillOf, useSaved } from '../../model/index.ts'
import styles from './lesson.module.css'

interface ToldProps {
  topic: Topic
  /** На телефоне без слова «Тема»: в итоге урока и так тесно. */
  brief?: boolean
  children: ReactNode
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
export function NamedTopic({ topic, onRead }: { topic: Topic; onRead(): void }) {
  const { t } = useI18n()
  return (
    <Told topic={topic}>
      <Button onClick={onRead}>{t('Страница учебника')}</Button>
    </Told>
  )
}
/** Ступень темы. from: сколько камней было до занятия, новые лягут на глазах. */
export function TopicRank({ topic, from }: { topic: Topic; from?: number }) {
  const state = useSaved()
  return <Rank {...rankOf(skillOf(state, topic, Date.now()))} from={from} />
}
export function RankedTopic({ topic, from, brief }: { topic: Topic; from: number; brief?: boolean }) {
  return (
    <Told topic={topic} brief={brief}>
      <TopicRank topic={topic} from={from} />
    </Told>
  )
}
