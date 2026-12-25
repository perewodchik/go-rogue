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
import { withEvidence } from './evidence.ts'
import { nextAdvice } from './next.ts'
import { skillOf } from './skill-of.ts'

interface Sample {
  name: string
  topics: { id: string; facts: { ok: boolean; met: boolean; t: string; have: number; need: number }[] }[]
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

test.each(samples.map((sample, i) => ({ ...sample, i })))('навыки как в прототипе: $name', (sample) => {
  const state = stateOf(sample.i)
  const { phrase, t } = i18n.now
  // Прототип заводил пустую запись темы уже от того, что в неё заглянули.
  const ready = Object.entries(sample.ready).filter(([, evidence]) => Object.keys(evidence).length)
  expect(state.skill).toEqual(Object.fromEntries(ready))
  const skills = topics.map((topic) => {
    const { level, max, open, last, dueAt, due, facts } = skillOf(state, topic, NOW)
    const texts = facts.map(({ ok, met, text, have, need }) => ({ ok, met, t: phrase(text), have, need }))
    return { id: topic.id, level, max, open, last, dueAt, due, facts: texts }
  })
  expect(skills).toEqual(
    sample.topics.map((topic) => ({
      ...topic,
      // На уроке ошибок больше не считаем, и слов о первом разе нет.
      facts: topic.facts.map(({ ok, met, t, have, need }) => {
        return { ok, met, t: t.replace(/^(Вопросы уроков) с первого раза/, '$1'), have, need }
      }),
    })),
  )
  expect(chooseMix(state, NOW, 8, seededRandom(7))).toEqual(sample.mix)
  expect(topics.map((topic) => chooseTasks(state, topic, 5, seededRandom(7)))).toEqual(sample.tasks)
  const advice = nextAdvice(state, NOW, seededRandom(7))
  expect({ topic: advice.topic?.id ?? null, why: phrase(advice.why), act: t(advice.label) }).toEqual(
    sample.next,
  )
  // В прототипе тропа кончалась рынком, теперь за ним храм.
  expect(currentStep(state)?.id).toBe(sample.current ?? 'st-temple')
  const counts = districts.map((district) => districtCount(state, district))
  expect(counts.map(({ done, all }) => [done, all])).toEqual(sample.districts)
})

test('темы, по которым ищем случаи в партиях, есть в списке', () => {
  for (const id of ['atari', 'snap', 'link', 'finish', 'eyes']) expect(findTopic(id)?.inGames).toBe(true)
})
