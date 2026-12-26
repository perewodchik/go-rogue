import { type TopicGroup as Group, topics } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { cx, Icon } from '@tropa/ui'
import { useId, useState } from 'react'
import { type Saved, skillOf } from '../../model/index.ts'
import { readJson, writeJson } from '../../platform/index.ts'
import { TopicCard } from './TopicCard.tsx'
import styles from './TopicGroup.module.css'

/** Какие группы свёрнуты, помнит этот браузер. */
const KEY = 'tropa.folded'
const foldedNow = (): string[] => {
  const known = readJson<unknown>(KEY)
  return Array.isArray(known) ? known.filter((id) => typeof id === 'string') : []
}

/** Группа тем. Нажали на заголовок, и она свернулась: остаётся название и сколько решено. */
export function TopicGroup({ group, state }: { group: Group; state: Saved }) {
  const { t } = useI18n()
  const [isOpen, setIsOpen] = useState(() => !foldedNow().includes(group.id))
  const body = useId()
  const own = topics.filter((topic) => topic.group === group.id)
  const skills = own.map((topic) => skillOf(state, topic))
  const all = skills.reduce((sum, { tasks }) => sum + tasks.length, 0)
  const solved = skills.reduce((sum, skill) => sum + skill.solved, 0)
  const toggle = () => {
    const others = foldedNow().filter((id) => id !== group.id)
    writeJson(KEY, isOpen ? [...others, group.id] : others)
    setIsOpen(!isOpen)
  }
  return (
    <section className={cx(styles['group'], isOpen && styles['open'])}>
      <h3>
        <button type="button" aria-expanded={isOpen} aria-controls={body} onClick={toggle}>
          <span>{t(group.title)}</span>
          {all > 0 && <small>{t('Решено {k} из {n}', { k: solved, n: all })}</small>}
          <Icon name="next" />
        </button>
      </h3>
      <div id={body} className={styles['fold']} inert={!isOpen}>
        <ul>
          {own.map((topic) => (
            <TopicCard key={topic.id} topic={topic} state={state} />
          ))}
        </ul>
      </div>
    </section>
  )
}
