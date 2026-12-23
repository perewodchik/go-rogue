import { type Topic, topics } from '@tropa/content'
import type { Message } from '@tropa/i18n'
import type { Saved } from '../saved/types.ts'
import { dueAt, evidenceOf } from './evidence.ts'
import { factTexts } from './facts.ts'
import { measure, type Rung } from './levels.ts'

export interface Fact extends Rung {
  /** Ступень взята. Она остаётся взятой, даже если условие больше не выполнено. */
  ok: boolean
  text: Message
}
export interface Skill {
  topic: Topic
  level: number
  max: number
  /** Пройден хотя бы один урок темы. */
  open: boolean
  last: number | null
  dueAt: number | null
  /** Пора освежить. */
  due: boolean
  facts: Fact[]
}

export function skillOf(state: Saved, topic: Topic, now: number): Skill {
  const evidence = evidenceOf(state, topic.id)
  const { rungs, level: counted, max } = measure(state, topic)
  const level = Math.min(max, Math.max(counted, evidence.top || 0))
  const texts = factTexts(rungs)
  const due = level >= 2 ? dueAt(evidence) : null
  return {
    topic,
    level,
    max,
    open: topic.lessons.some((id) => state.done[id]),
    last: evidence.last || null,
    dueAt: due,
    due: !!due && now >= due,
    facts: rungs.map((rung, i) => ({ ...rung, ok: i < level, text: texts[i]! })),
  }
}
export const allSkills = (state: Saved, now: number): Skill[] =>
  topics.map((topic) => skillOf(state, topic, now))
