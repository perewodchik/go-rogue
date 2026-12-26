// Навыки: одно предложение «что сейчас полезнее», шесть групп тем и подробности выбранной.
import { topicGroups, topics } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { Columns, cx, useWidth } from '@tropa/ui'
import { Fragment, useMemo, useRef, useState } from 'react'
import { nextAdvice, type Skill, skillOf, topicSoon, useSaved } from '../../model/index.ts'
import { NextTopic } from './NextTopic.tsx'
import styles from './SkillsScreen.module.css'
import { doneText, TopicDetails } from './TopicDetails.tsx'

/** Отсюда подробности стоят третьим столбцом, а не под строкой темы. */
const WIDE = 1060
const TWO_COLUMNS = 700

export function SkillsScreen() {
  const state = useSaved()
  const advice = useMemo(() => nextAdvice(state), [state])
  const place = useRef<HTMLDivElement>(null)
  const isWide = useWidth(place) >= WIDE
  const [picked, pick] = useState<string | null>(null)
  // На широком экране подробности открыты всегда.
  if (isWide && !picked) pick(advice.topic?.id ?? topics.find((x) => skillOf(state, x).open)?.id ?? 'atari')
  const choose = (id: string) => pick(!isWide && picked === id ? null : id)
  const details = topics
    .filter(({ id }) => id === picked)
    .map((topic) => <TopicDetails key={topic.id} state={state} topic={topic} isCard={isWide} />)
  const groups = topicGroups.map((group) => (
    <Group key={group.id} title={group.title}>
      {topics
        .filter((topic) => topic.group === group.id)
        .map((topic) => (
          <Fragment key={topic.id}>
            <Row
              skill={skillOf(state, topic)}
              soon={topicSoon(state, topic)}
              isPicked={topic.id === picked}
              onPick={() => choose(topic.id)}
            />
            {!isWide && topic.id === picked && details}
          </Fragment>
        ))}
    </Group>
  ))
  return (
    <div ref={place}>
      <NextTopic advice={advice} />
      <div className={cx(styles['main'], isWide && styles['wide'])}>
        <Columns widths={[[isWide ? 0 : TWO_COLUMNS, 2]]} items={groups} />
        {isWide && <aside>{details}</aside>}
      </div>
    </div>
  )
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  const { t } = useI18n()
  return (
    <section className={styles['group']}>
      <h2>{t(title)}</h2>
      {children}
    </section>
  )
}

interface RowProps {
  skill: Skill
  /** Где тема откроется. */
  soon: string
  isPicked: boolean
  onPick(): void
}
function Row({ skill, soon, isPicked, onPick }: RowProps) {
  const i18n = useI18n()
  const { topic, open } = skill
  return (
    <button
      type="button"
      className={cx(styles['row'], !open && styles['off'], isPicked && styles['picked'])}
      aria-expanded={isPicked}
      onClick={onPick}
    >
      <span>
        <b>{i18n.t(topic.title)}</b>
        <small>{open ? doneText(skill, i18n) : soon}</small>
      </span>
    </button>
  )
}
