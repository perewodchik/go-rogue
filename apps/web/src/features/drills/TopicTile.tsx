import { MiniBoard } from '@tropa/board'
import type { Topic } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { Meter } from '@tropa/ui'
import type { Saved } from '../../model/index.ts'
import { open } from '../../nav/index.ts'
import { topicTasks } from './topic-tasks.ts'
import styles from './Tiles.module.css'

/** Тема, в которой уже есть задачи. */
export function TopicTile({ topic, state }: { topic: Topic; state: Saved }) {
  const { t } = useI18n()
  const { all, solved, picture } = topicTasks(state, topic)
  return (
    <li>
      <button
        type="button"
        className={styles['tile']}
        onClick={() => open({ kind: 'topic', topic: topic.id })}
      >
        <MiniBoard position={picture!} size={68} />
        <span>
          <b>{t(topic.title)}</b>
          <small>{t('Решено {k} из {n}', { k: solved, n: all })}</small>
          <Meter done={solved} of={all} className={styles['meter']!} />
        </span>
      </button>
    </li>
  )
}
