// Навыки на обзоре аккаунта: одна строка на группу тем. Подробности на вкладке «Навыки».
import { type TopicGroup, topicGroups, topics } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import type { CSSProperties } from 'react'
import { type Skill, skillOf, useSaved } from '../../model/index.ts'
import { go } from '../../nav/index.ts'
import styles from './SkillsBrief.module.css'

export function SkillsBrief() {
  const state = useSaved()
  return (
    <div className={styles['groups']}>
      {topicGroups.map((group) => (
        <Group
          key={group.id}
          group={group}
          skills={topics.filter((topic) => topic.group === group.id).map((topic) => skillOf(state, topic))}
        />
      ))}
    </div>
  )
}

const sum = (numbers: number[]) => numbers.reduce((all, number) => all + number, 0)

/** Полоска: какая часть тем группы решена. */
function Group({ group, skills }: { group: TopicGroup; skills: Skill[] }) {
  const { t } = useI18n()
  const count = { k: skills.filter((skill) => skill.open).length, n: skills.length }
  const share = sum(skills.map((skill) => skill.share)) / skills.length
  return (
    <button
      type="button"
      aria-label={t('{g}. Открыто тем: {k} из {n}', { g: t(group.title), ...count })}
      onClick={() => go({ screen: 'account', tab: 'skills' })}
    >
      <b>{t(group.title)}</b>
      <small>{t('Открыто тем: {k} из {n}', count)}</small>
      <i style={{ '--done': share } as CSSProperties} />
    </button>
  )
}
