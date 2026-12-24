// Навыки на обзоре аккаунта: что полезнее сейчас и столбик ступеней у каждой темы.
import { type TopicGroup, topicGroups, topics } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { Button, cx } from '@tropa/ui'
import { useMemo } from 'react'
import { nextAdvice, type Skill, skillOf, useSaved } from '../../model/index.ts'
import { go } from '../../nav/index.ts'
import { NextTopic } from './NextTopic.tsx'
import styles from './SkillsBrief.module.css'

const openAll = () => go({ screen: 'account', tab: 'skills' })

export function SkillsBrief() {
  const { t } = useI18n()
  const state = useSaved()
  const advice = useMemo(() => nextAdvice(state, Date.now()), [state])
  return (
    <div className={styles['brief']}>
      <NextTopic advice={advice} small />
      <div className={styles['groups']}>
        {topicGroups.map((group) => (
          <Group
            key={group.id}
            group={group}
            skills={topics
              .filter((topic) => topic.group === group.id)
              .map((topic) => skillOf(state, topic, Date.now()))}
          />
        ))}
      </div>
      <Button onClick={openAll}>{t('Все темы')}</Button>
    </div>
  )
}

function Group({ group, skills }: { group: TopicGroup; skills: Skill[] }) {
  const { t } = useI18n()
  const count = { k: skills.filter((skill) => skill.open).length, n: skills.length }
  return (
    <button
      type="button"
      aria-label={t('{g}. Открыто тем: {k} из {n}', { g: t(group.title), ...count })}
      onClick={openAll}
    >
      <b>{t(group.title)}</b>
      <span>
        {skills.map((skill) => (
          <Pile key={skill.topic.id} skill={skill} />
        ))}
      </span>
    </button>
  )
}

const OWN = 3
function Pile({ skill: { topic, open, level, max } }: { skill: Skill }) {
  const { t } = useI18n()
  return (
    <i className={cx(styles['pile'], !open && styles['off'])} title={t(topic.title)}>
      {Array.from({ length: max }, (_, i) => (
        <b key={i} className={cx(i < level && styles['on'], i === OWN && styles['own'])} />
      ))}
    </i>
  )
}
