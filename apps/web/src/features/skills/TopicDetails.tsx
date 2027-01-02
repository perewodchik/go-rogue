import { findLesson, type Topic } from '@tropa/content'
import { type Translator, useI18n } from '@tropa/i18n'
import { Button, cx } from '@tropa/ui'
import {
  chooseTasks,
  isDone,
  nextOfTopic,
  openPositions,
  type Saved,
  type Skill,
  skillOf,
} from '../../model/index.ts'
import { go, open } from '../../nav/index.ts'
import styles from './TopicDetails.module.css'

export interface TopicDetailsProps {
  topic: Topic
  state: Saved
  /** Отдельной карточкой с названием, а не под строкой темы. */
  isCard: boolean
}
export function TopicDetails({ topic, state, isCard }: TopicDetailsProps) {
  const i18n = useI18n()
  const { t } = i18n
  const skill = skillOf(state, topic)
  const later = whereNext(state, skill, i18n)
  return (
    <div className={cx(styles['details'], isCard && styles['card'])} aria-live="polite">
      {isCard && <h3>{t(topic.title)}</h3>}
      {isCard && skill.open && <p className={styles['done']}>{doneText(skill, i18n)}</p>}
      {later && <p className={styles['small']}>{later}</p>}
      <Ways topic={topic} state={state} />
    </div>
  )
}

/** Чем заняться по теме. */
function Ways({ topic, state }: { topic: Topic; state: Saved }) {
  const { t } = useI18n()
  const positions = openPositions(state, topic)
  const position = positions.find((index) => !isDone(state, `pos-${index}`)) ?? positions[0]
  return (
    <div className={styles['ways']}>
      {chooseTasks(state, topic).length > 0 && (
        <Button onClick={() => open({ kind: 'topic', topic: topic.id })}>{t('Задачи')}</Button>
      )}
      {position !== undefined && (
        <Button onClick={() => open({ kind: 'position', index: position })}>{t('Доиграть')}</Button>
      )}
      <Button onClick={() => go({ screen: 'book', place: { shelf: 'manual', page: topic.page } })}>
        {t('Страница справочника')}
      </Button>
    </div>
  )
}

/** Сколько по теме сделано. В теме без задач считаем доигранные позиции. */
export function doneText({ topic, tasks, solved, won }: Skill, { t }: Translator): string {
  if (tasks.length) return t('Решено {k} из {n}', { k: solved, n: tasks.length })
  const all = topic.positions.length
  return all ? t('Доиграно с победой: {k} из {m}', { k: won, m: all }) : ''
}

function whereNext(state: Saved, { topic, open }: Skill, { t }: Translator): string {
  const { lesson, district } = nextOfTopic(state, topic)
  if (!district) return ''
  const d = t(district.name)
  if (!lesson) return t('Откроется в районе «{d}».', { d })
  const place = { l: t(findLesson(lesson)!.title), d }
  return open ? t('Дальше в теме урок «{l}», {d}.', place) : t('Откроет урок «{l}», {d}.', place)
}
