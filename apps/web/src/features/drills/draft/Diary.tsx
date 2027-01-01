// Тетрадь ученика: темы по разделам. У каждой столько кружков, сколько задач, решённые закрашены.
import { type Topic, topicGroups, topics } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { Icon } from '@tropa/ui'
import { type Saved, skillOf } from '../../../model/index.ts'
import { open } from '../../../nav/index.ts'
import styles from './Diary.module.css'

/** Разделов на левой странице. */
const LEFT = 3

export function Diary({ state }: { state: Saved }) {
  const { t } = useI18n()
  if (!topics.some((topic) => skillOf(state, topic).tasks.length)) return null
  return (
    <section className={styles['diary']} aria-label={t('По темам')}>
      {[topicGroups.slice(0, LEFT), topicGroups.slice(LEFT)].map((groups, side) => (
        <div key={side} className={styles['page']}>
          {groups.map(({ id, title }) => (
            <div key={id}>
              <h3>{t(title)}</h3>
              <ul>
                {topics
                  .filter(({ group }) => group === id)
                  .map((topic) => (
                    <Line key={topic.id} topic={topic} state={state} />
                  ))}
              </ul>
            </div>
          ))}
        </div>
      ))}
    </section>
  )
}

function Line({ topic, state }: { topic: Topic; state: Saved }) {
  const { t } = useI18n()
  const { tasks, solved } = skillOf(state, topic)
  const title = t(topic.title)
  if (!tasks.length) return <li className={styles['closed']}>{title}</li>
  const isAll = solved === tasks.length
  return (
    <li>
      <button type="button" onClick={() => open({ kind: 'topic', topic: topic.id })}>
        <b>{title}</b>
        <span title={`${solved}/${tasks.length}`}>
          {isAll ? (
            <Icon name="tick" />
          ) : (
            tasks.map((_, i) => <i key={i} data-on={i < solved || undefined} />)
          )}
        </span>
      </button>
    </li>
  )
}
