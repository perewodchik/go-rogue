import { expect, test } from 'vitest'
import { lessons, lessonSteps, problemSteps, replyTo } from './index.ts'

const solves = lessons
  .flatMap((lesson) => [...lessonSteps(lesson), ...problemSteps(lesson.id)])
  .flatMap((step) => (step.kind === 'solve' ? [step] : []))
  // Остальные начинает соперник: там ученик ходит уже в другой позиции.
  .filter(({ line, answers }) => line[0]![0] === answers)

test('для первого хода каждой задачи ответы соперника прочитаны', async () => {
  const missing: string[] = []
  for (const { position, answers, ref } of solves)
    if (!(await replyTo(position, answers, 'aa'))) missing.push(JSON.stringify(ref))
  // Поменяли задачу? npm run replies дочитает новые позиции.
  expect(missing).toEqual([])
})
