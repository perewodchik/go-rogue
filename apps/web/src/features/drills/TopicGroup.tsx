import { type TopicGroup as Group, topics } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { Meter } from '@tropa/ui'
import { type Saved, skillOf, topicSoon } from '../../model/index.ts'
import { Row } from './Row.tsx'
import { TopicTile } from './TopicTile.tsx'
import tiles from './Tiles.module.css'

const topicsOf = (group: Group) => topics.filter((topic) => topic.group === group.id)

/** Группа тем: сколько решено, темы с задачами плитками, остальные строкой. */
export function TopicGroup({ group, state }: { group: Group; state: Saved }) {
  const { t } = useI18n()
  const own = topicsOf(group).map((topic) => ({ topic, skill: skillOf(state, topic) }))
  const open = own.filter(({ skill }) => skill.tasks.length > 0)
  const later = own.filter(({ skill }) => !skill.tasks.length)
  const all = open.reduce((sum, { skill }) => sum + skill.tasks.length, 0)
  const solved = open.reduce((sum, { skill }) => sum + skill.solved, 0)
  return (
    <Row
      title={t(group.title)}
      about={
        <>
          <span>{t('Решено {k} из {n}', { k: solved, n: all })}</span>
          <Meter done={solved} of={all} />
        </>
      }
    >
      <ul className={tiles['tiles']}>
        {open.map(({ topic }) => (
          <TopicTile key={topic.id} topic={topic} state={state} />
        ))}
      </ul>
      {later.length > 0 && (
        <ul className={tiles['soon']}>
          {later.map(({ topic }) => (
            <li key={topic.id}>
              <b>{t(topic.title)}</b> {topicSoon(state, topic)}
            </li>
          ))}
        </ul>
      )}
    </Row>
  )
}

/** Группы, где задач ещё нет: одной полкой, у каждой видно, когда откроется первая тема. */
export function LaterGroups({ groups, state }: { groups: readonly Group[]; state: Saved }) {
  const { t } = useI18n()
  return (
    <Row title={t('Откроются позже')} about={t('Задачи приходят из уроков')}>
      <ul className={tiles['tiles']}>
        {groups.map((group) => (
          <li key={group.id} className={`${tiles['tile']} ${tiles['plain']}`}>
            <span>
              <b>{t(group.title)}</b>
              <small>{topicSoon(state, topicsOf(group)[0]!)}</small>
            </span>
          </li>
        ))}
      </ul>
    </Row>
  )
}
