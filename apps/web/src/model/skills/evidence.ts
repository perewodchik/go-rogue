// Доказательства навыков: что и когда человек сделал сам.
import {
  findTopic,
  route,
  type SkipLevel,
  type Topic,
  topicOfLesson,
  topicOfPosition,
  topics,
} from '@tropa/content'
import type { ExerciseRef } from '@tropa/content'
import type { Evidence, Saved, SkillMeta } from '../saved/types.ts'
import { keyOf, problemsOf, quizOf } from './exercises.ts'

/** С какого шага начинал тот, кто уже умел играть. */
export const SKIP_TO: Record<SkipLevel, string> = { rules: '0.05', tea: 'goro', market: 'fumi' }

export const metaOf = (state: Saved): SkillMeta =>
  (state.skill['$'] as SkillMeta | undefined) ?? { v: 1, read: [] }
export const evidenceOf = (state: Saved, topic: string): Evidence =>
  (state.skill[topic] as Evidence | undefined) ?? {}

const stamps = (keys: (string | number)[], at: number): Record<string, number> =>
  Object.fromEntries(keys.map((key) => [key, at]))

/** Первый запуск с навыками: прежний прогресс превращаем в доказательства, лишнего не приписываем. */
export function withEvidence(state: Saved, now: number): Saved {
  if (state.skill?.['$']) return state
  const skill: Saved['skill'] = { ...state.skill, $: { v: 1, read: [] } }
  for (const topic of topics) {
    const evidence = fromProgress(state, topic, now)
    if (Object.keys(evidence).length) skill[topic.id] = evidence
  }
  return { ...state, skill }
}

function fromProgress(state: Saved, topic: Topic, now: number): Evidence {
  // Пропущенные уроки открыты, но ничего не доказывают.
  const from = state.skip ? route.findIndex((step) => step.id === SKIP_TO[state.skip!]) : 0
  const mistakes = new Set(state.fix.map(keyOf))
  const seen = topic.lessons.filter(
    (id) => state.done[id] && route.findIndex((step) => step.id === id) >= from,
  )
  const solved = [
    ...quizOf({ ...topic, lessons: seen }),
    ...problemsOf(topic).filter(({ ref }) => state.done[`drill-${ref.lesson}`]),
  ]
    .map(({ ref }) => keyOf(ref))
    .filter((key) => !mistakes.has(key))
  const won = topic.positions.filter((index) => state.done[`pos-${index}`])
  return {
    ...(seen.length && { seen: stamps(seen, now) }),
    ...(solved.length && { ok: stamps(solved, now) }),
    ...(won.length && { pos: stamps(won, now) }),
  }
}

export type NewEvidence =
  | { type: 'lesson'; lesson: string }
  | {
      type: 'answer'
      ref: ExerciseRef
      ok: boolean
      first: boolean
      hint?: boolean
      mix?: boolean
      /** Ответ на уроке: засчитываем и после показанного пункта. */
      taught?: boolean
    }
  | { type: 'position'; index: number; won: boolean }
  | { type: 'game'; id: string; at: number; cases: Record<string, (0 | 1)[]> }

/** Записывает доказательство. Сделанного не отнимаем. */
export function recordEvidence(state: Saved, news: NewEvidence, now: number): Saved {
  const ready = withEvidence(state, now)
  if (news.type !== 'game') {
    const topic = topicOf(news)
    const added = topic && add(evidenceOf(ready, topic.id), news, now)
    return added ? put(ready, topic, added) : ready
  }
  let result = ready
  for (const [id, cases] of Object.entries(news.cases)) {
    const added = addCases(evidenceOf(result, id), news, cases)
    if (added) result = put(result, findTopic(id)!, added)
  }
  return result
}

const put = (state: Saved, topic: Topic, evidence: Evidence): Saved => ({
  ...state,
  skill: { ...state.skill, [topic.id]: evidence },
})

type SingleEvidence = Exclude<NewEvidence, { type: 'game' }>
function topicOf(news: SingleEvidence): Topic | undefined {
  if (news.type === 'position') return topicOfPosition(news.index)
  return topicOfLesson(news.type === 'lesson' ? news.lesson : news.ref.lesson)
}

function add(evidence: Evidence, news: SingleEvidence, at: number): Evidence | null {
  if (news.type === 'lesson') return { ...evidence, seen: { ...evidence.seen, [news.lesson]: at } }
  if (news.type === 'position')
    return news.won ? { ...evidence, pos: { ...evidence.pos, [news.index]: at } } : null
  // Верный пункт уже показали: ответ ещё не свой.
  if (!news.ok || (news.hint && !news.taught)) return null
  return { ...evidence, ok: { ...evidence.ok, [keyOf(news.ref)]: at } }
}

/** Повтор той же партии заменяет её случаи. */
function addCases(
  evidence: Evidence,
  { id, at }: { id: string; at: number },
  cases: (0 | 1)[],
): Evidence | null {
  const old = evidence.game ?? []
  const game = [...old.filter((item) => item.id !== id), ...cases.map((ok) => ({ id, at, ok }))]
    .sort((a, b) => a.at - b.at)
    .slice(-10)
  return game.length ? { ...evidence, game } : null
}
