import { findTopic, route } from '@tropa/content'
import { expect, test } from 'vitest'
import { NOW } from '../../../../../tests/support/browser.ts'
import { STATES } from '../../../../../tests/support/states.ts'
import type { Saved } from '../saved/types.ts'
import { withEvidence } from './evidence.ts'
import { skillOf } from './skill-of.ts'

/** Пройдено всё до шага, сам шаг не пройден. */
function before(step: string): Saved {
  const steps = route.slice(
    0,
    route.findIndex(({ id }) => id === step),
  )
  const state = structuredClone(STATES[0]!.state) as unknown as Saved
  return withEvidence({ ...state, done: Object.fromEntries(steps.map(({ id }) => [id, 1])) } as Saved, NOW)
}
const lessonsOf = (state: Saved) => skillOf(state, findTopic('kill')!, NOW).facts[0]!

test('уроки храма не мешают взять ступень на рынке и появляются в теме уже в храме', () => {
  expect(lessonsOf(before('st-temple'))).toMatchObject({ have: 3, need: 3, met: true })
  const inTemple = before('2.01')
  expect(lessonsOf(inTemple)).toMatchObject({ have: 3, need: 10, met: false })
  // Ступень, взятую на рынке, храм не отнимает.
  expect(skillOf(before('st-temple'), findTopic('kill')!, NOW).level).toBeGreaterThan(0)
})
