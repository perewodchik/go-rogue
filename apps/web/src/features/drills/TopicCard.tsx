import { MiniBoard } from '@tropa/board'
import { positions, type Topic } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { cx, Rank } from '@tropa/ui'
import { isDone, lessonOfPosition, rankOf, type Saved, skillOf, topicSoon } from '../../model/index.ts'
import { open } from '../../nav/index.ts'
import { findLesson } from '@tropa/content'
import { pictureOfPlay } from './picture.ts'
import { topicTasks } from './topic-tasks.ts'
import styles from './DrillsScreen.module.css'

/** Тема: сколько решено и ступень. Закрытая говорит, где откроется. */
export function TopicCard({ topic, state }: { topic: Topic; state: Saved }) {
  const { t } = useI18n()
  const { all, solved, picture } = topicTasks(state, topic)
  if (!picture)
    return (
      <li className={cx(styles['card'], styles['closed'])}>
        <b>{t(topic.title)}</b>
        <small>{topicSoon(state, topic)}</small>
      </li>
    )
  const skill = skillOf(state, topic, Date.now())
  return (
    <li>
      <button
        type="button"
        className={styles['card']}
        onClick={() => open({ kind: 'topic', topic: topic.id })}
      >
        <MiniBoard position={picture} size={76} />
        <span>
          <b>{t(topic.title)}</b>
          {skill.due ? (
            <small className={styles['due']}>{t('Пора освежить')}</small>
          ) : (
            <small>{t('Решено {k} из {n}', { k: solved, n: all })}</small>
          )}
        </span>
        <Rank {...rankOf(skill)} />
      </button>
    </li>
  )
}

/** Позиция, которую доигрывают против соперника. far: откроется не скоро, на телефоне не показываем. */
export function PositionCard({ index, state, far }: { index: number; state: Saved; far: boolean }) {
  const { t } = useI18n()
  const position = positions[index]!
  const lesson = lessonOfPosition(index)!
  const isOpen = isDone(state, lesson)
  const goal = isDone(state, `pos-${index}`) ? t('Доиграна с победой') : t(position.goal)
  return (
    <li className={far ? styles['far'] : undefined}>
      <button
        type="button"
        className={cx(styles['card'], styles['position'], !isOpen && styles['locked'])}
        disabled={!isOpen}
        onClick={() => open({ kind: 'position', index })}
      >
        <MiniBoard position={pictureOfPlay(position)} size={84} />
        <span>
          <b>{t(position.title)}</b>
          <small>{isOpen ? goal : t('После урока «{l}»', { l: t(findLesson(lesson)!.title) })}</small>
        </span>
      </button>
    </li>
  )
}
