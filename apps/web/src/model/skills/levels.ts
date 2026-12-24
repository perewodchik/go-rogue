// Ступени навыка: знаю, читаю, узнаю сам, применяю.
import { type Topic } from '@tropa/content'
import type { Evidence, Saved } from '../saved/types.ts'
import { keyOf, problemsOf, quizOf } from './exercises.ts'
import { reachedPart } from './reached.ts'

export interface Rung {
  /** Условие ступени выполнено. */
  met: boolean
  have: number
  need: number
  /** Сколько всего вопросов и сколько из них решено. */
  all?: number
  solved?: number
  kind?: 'problems' | 'position' | 'quiz'
  /** Сколько случаев было в партиях. */
  seen?: number
  /** В партиях эту тему не отследить. */
  off?: boolean
  /** Уроки открыты, но пройдены не здесь. */
  skipped?: boolean
}
export interface Measure {
  rungs: [Rung, Rung, Rung, Rung]
  level: number
  max: number
}

/** Считает по доказательствам. Показывать надо skillOf: там учтено, что ступень не отнимают. */
export function measure(state: Saved, whole: Topic): Measure {
  const topic = reachedPart(state, whole)
  const evidence = (state.skill[topic.id] as Evidence | undefined) ?? {}
  const rungs: Measure['rungs'] = [
    lessonsRung(state, topic, evidence),
    answersRung(state, topic, evidence),
    mixRung(evidence),
    gamesRung(topic, evidence),
  ]
  const max = topic.inGames ? 4 : 3
  let level = 0
  while (level < max && rungs[level]!.met) level++
  return { rungs, level, max }
}

function lessonsRung(state: Saved, { lessons }: Topic, evidence: Evidence): Rung {
  const have = lessons.filter((id) => state.done[id]).length
  const need = lessons.length
  const skipped = have > 0 && !Object.keys(evidence.seen ?? {}).length
  return { have, need, met: need > 0 && have === need, skipped }
}

function answersRung(state: Saved, topic: Topic, evidence: Evidence): Rung {
  const problems = problemsOf(topic)
  const won = topic.positions.filter((i) => evidence.pos?.[i] || state.done[`pos-${i}`]).length
  const kind = problems.length ? 'problems' : topic.positions.length ? 'position' : 'quiz'
  if (kind === 'position')
    return { kind, have: won, need: 1, all: topic.positions.length, solved: won, met: won > 0 }
  const asked = kind === 'problems' ? problems : quizOf(topic)
  const solved = asked.filter(({ ref }) => evidence.ok?.[keyOf(ref)]).length
  const need = Math.min(3, asked.length)
  return {
    kind,
    have: Math.min(solved, need),
    need,
    all: asked.length,
    solved,
    met: won > 0 || (need > 0 && solved >= need),
  }
}

function mixRung({ mix = [] }: Evidence): Rung {
  const good = mix.filter(([, ok]) => ok).length
  return { have: Math.min(good, 2), need: 2, met: good >= 2 }
}

function gamesRung({ inGames }: Topic, { game = [] }: Evidence): Rung {
  const recent = game.slice(-5)
  const have = recent.filter(({ ok }) => ok).length
  return { have, need: 3, seen: recent.length, met: !!inGames && have >= 3, off: !inGames }
}
