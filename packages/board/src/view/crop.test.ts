import { lessons, lessonSteps } from '@tropa/content'
import { expect, test } from 'vitest'
import { readGolden } from '../../../../tests/support/golden.ts'
import { asBefore } from '../../../../tests/support/temple.ts'
import { crop } from './crop.ts'

test('кадр каждого шага каждого урока как в прототипе', () => {
  const golden = readGolden('lesson-steps') as { id: string; views: object[] }[]
  for (const { id, views } of golden) {
    const steps = asBefore(id, lessonSteps(lessons.find((lesson) => lesson.id === id)!), views)
    // У задачи видно и место, где пойдёт решение.
    const mine = steps.map((step) =>
      crop(step.kind === 'solve' ? { ...step.position, moves: step.line } : step.position),
    )
    expect(
      mine.map(({ size, ...rest }) => ({ n: size, ...rest })),
      id,
    ).toEqual(views)
  }
})
