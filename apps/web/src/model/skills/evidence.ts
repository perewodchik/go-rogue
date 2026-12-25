// Доказательства навыков: что и когда человек сделал сам. Из них считаются ступени.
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
import { measure } from './levels.ts'

const DAY = 864e5
/** Через сколько дней пора освежить: с каждым верным ответом в срок дольше. */
const WAIT_DAYS = [1, 3, 7, 21, 60]
/** С какого шага начинал тот, кто уже умел играть. */
export const SKIP_TO: Record<SkipLevel, string> = { rules: '0.05', tea: 'goro', market: 'fumi' }

export const metaOf = (state: Saved): SkillMeta =>
  (state.skill['$'] as SkillMeta | undefined) ?? { v: 1, read: [] }
export const evidenceOf = (state: Saved, topic: string): Evidence =>
  (state.skill[topic] as Evidence | undefined) ?? {}

/** Когда тему пора освежить. */
export const dueAt = ({ last, k }: Evidence): number | null => (last ? last + WAIT_DAYS[k || 0]! * DAY : null)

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
  const ready = { ...state, skill }
  for (const topic of topics) {
    const evidence = skill[topic.id] as Evidence | undefined
    if (evidence) skill[topic.id] = { ...evidence, top: measure(ready, topic).level }
  }
  return ready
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
    ...((solved.length || won.length) && { last: now, k: 0 }),
  }
}

/** Верный ответ раньше срока подтверждает навык, но срок не растит. */
function right(evidence: Evidence, at: number): Evidence {
  const { k, last } = evidence
  const inTime = k !== undefined && !!last && at >= dueAt(evidence)!
  const next = k === undefined || !last ? 0 : inTime ? Math.min(k + 1, WAIT_DAYS.length - 1) : k
  return { ...evidence, k: next, last: Math.max(last || 0, at) }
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
      /** Ответ на уроке: засчитываем верный, а ошибки не считаем. */
      taught?: boolean
    }
  | { type: 'position'; index: number; won: boolean }
  | { type: 'game'; id: string; at: number; cases: Record<string, (0 | 1)[]> }

/** Записывает доказательство и поднимает ступень, если пора. Ступень не отнимаем. */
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

function put(state: Saved, topic: Topic, evidence: Evidence): Saved {
  const next = { ...state, skill: { ...state.skill, [topic.id]: evidence } }
  const top = Math.max(evidence.top || 0, measure(next, topic).level)
  return { ...next, skill: { ...next.skill, [topic.id]: { ...evidence, top } } }
}

type SingleEvidence = Exclude<NewEvidence, { type: 'game' }>
function topicOf(news: SingleEvidence): Topic | undefined {
  if (news.type === 'position') return topicOfPosition(news.index)
  return topicOfLesson(news.type === 'lesson' ? news.lesson : news.ref.lesson)
}

function add(evidence: Evidence, news: SingleEvidence, at: number): Evidence | null {
  if (news.type === 'lesson') return { ...evidence, seen: { ...evidence.seen, [news.lesson]: at } }
  if (news.type === 'position')
    return news.won ? right({ ...evidence, pos: { ...evidence.pos, [news.index]: at } }, at) : null
  if (news.taught ? !news.ok : !news.first) return null
  const good = news.ok && (news.taught || !news.hint)
  const answered = good
    ? right({ ...evidence, ok: { ...evidence.ok, [keyOf(news.ref)]: at } }, at)
    : { ...evidence, k: 0, last: at }
  return news.mix ? { ...answered, mix: addBlind(evidence.mix ?? [], at, good) } : answered
}

/** Ответы в смеси: помним по четыре последних верных и неверных. */
function addBlind(mix: NonNullable<Evidence['mix']>, at: number, good: boolean) {
  const all: typeof mix = [...mix, [at, good ? 1 : 0]]
  return ([1, 0] as const)
    .flatMap((value) => all.filter((answer) => answer[1] === value).slice(-4))
    .sort((a, b) => a[0] - b[0])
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
  if (!game.length) return null
  const isNew = !old.some((item) => item.id === id)
  const next = { ...evidence, game }
  return isNew && cases.includes(1) ? right(next, Math.max(at, evidence.last || 0)) : next
}
