import { districts, topics, findTopic } from '@tropa/content'
import type { ExerciseRef } from '@tropa/content'
import { i18n } from '@tropa/i18n'
import { afterAll, beforeAll, expect, test, vi } from 'vitest'
import { readGolden } from '../../../../../tests/support/golden.ts'
import { NOW } from '../../../../../tests/support/browser.ts'
import { seededRandom } from '../../../../../tests/support/random.ts'
import { STATES } from '../../../../../tests/support/states.ts'
import type { Saved } from '../saved/types.ts'
import { currentStep, districtCount } from '../trail.ts'
import { chooseMix, chooseTasks } from './choose.ts'
import { evidenceOf, recordEvidence, withEvidence } from './evidence.ts'
import { nextAdvice } from './next.ts'
import { skillOf } from './skill-of.ts'

interface Sample {
  name: string
  topics: { id: string; open: boolean; all: number; solved: number; won: number }[]
  mix: ExerciseRef[]
  next: { topic: string | null; why: string; act: string }
  tasks: ExerciseRef[][]
  ready: Saved['skill']
  current: string | null
  districts: [number, number][]
}
const samples = readGolden<Sample[]>('skills')
const stateOf = (i: number) => withEvidence(structuredClone(STATES[i]!.state) as unknown as Saved, NOW)

beforeAll(() => vi.useFakeTimers({ now: NOW }))
afterAll(() => vi.useRealTimers())

test.each(samples.map((sample, i) => ({ ...sample, i })))('навыки: $name', (sample) => {
  const state = stateOf(sample.i)
  const { phrase, t } = i18n.now
  // Прототип заводил пустую запись темы уже от того, что в неё заглянули.
  const ready = Object.entries(sample.ready).filter(([, evidence]) => Object.keys(evidence).length)
  expect(state.skill).toEqual(Object.fromEntries(ready))
  const skills = topics.map((topic) => {
    const { open, tasks, solved, won } = skillOf(state, topic)
    return { id: topic.id, open, all: tasks.length, solved, won }
  })
  expect(skills).toEqual(sample.topics)
  expect(chooseMix(state, 8, seededRandom(7))).toEqual(sample.mix)
  expect(topics.map((topic) => chooseTasks(state, topic, 5, seededRandom(7)))).toEqual(sample.tasks)
  const advice = nextAdvice(state)
  expect({ topic: advice.topic?.id ?? null, why: phrase(advice.why), act: t(advice.label) }).toEqual(
    sample.next,
  )
  // За рынком стоит храм.
  expect(currentStep(state)?.id).toBe(sample.current ?? 'st-temple')
  const counts = districts.map((district) => districtCount(state, district))
  expect(counts.map(({ done, all }) => [done, all])).toEqual(sample.districts)
})

test('темы, по которым ищем случаи в партиях, есть в списке', () => {
  for (const id of ['atari', 'snap', 'link', 'finish', 'eyes']) expect(findTopic(id)?.inGames).toBe(true)
})

test('задачу достаточно решить один раз: ошибка до этого не мешает, ошибка после не отнимает', () => {
  const ref = { lesson: '0.02', i: 0 }
  const answer = (state: Saved, ok: boolean, more = {}) =>
    recordEvidence(state, { type: 'answer', ref, ok, first: false, ...more }, NOW)
  const isDone = (state: Saved) => !!evidenceOf(state, 'atari').ok?.['0.02/0']
  const missed = answer(stateOf(0), false)
  expect(isDone(missed)).toBe(false)
  // Верный пункт показали: это ещё не решение.
  expect(isDone(answer(missed, true, { hint: true }))).toBe(false)
  const solved = answer(missed, true)
  expect(isDone(solved)).toBe(true)
  expect(isDone(answer(solved, false))).toBe(true)
})
