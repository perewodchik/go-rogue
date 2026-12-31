// Шаги о счёте в том виде, в каком их видит человек: доска целая, а ответ сходится с кусками и пояснением.
import { Board, sumUp } from '@tropa/go'
import { expect, test } from 'vitest'
import { askedPoints, countingOf, lessons, settled } from './index.ts'
import { lessonSteps, sourceSteps } from './steps.ts'

const steps = lessons.flatMap((lesson) => {
  const source = sourceSteps(lesson)
  return lessonSteps(lesson).flatMap((step, i) =>
    step.kind === 'count' ? [{ name: `${lesson.id}, ${i + 1}`, step, source: source[i]! }] : [],
  )
})

test.for(steps)('шаг о счёте $name: доска та же, что в материалах', ({ step, source }) => {
  expect(step.position).toEqual(source.position)
  expect(step.position.window).toBeUndefined()
  const board = Board.from(step.position)
  for (const point of step.dead ?? []) expect(board.at(point), point).toBeTruthy()
})

test.for(steps)('шаг о счёте $name: спрашивают о положительном числе', ({ step }) => {
  const { board, known } = settled(step)
  const { B, W } = sumUp(board, countingOf(step), known)
  const all = { B: B.land + B.more, W: W.land + W.more }
  const asked = askedPoints(step)
  for (const points of Object.values(asked)) expect(points).toBeGreaterThan(0)
  if (step.lead) expect(asked).toEqual({ [step.lead]: Math.abs(all.B - all.W) })
})
