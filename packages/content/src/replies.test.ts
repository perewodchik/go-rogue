import { expect, test } from 'vitest'
import { lessons, lessonSteps, problemSteps, replyTo, turnStep } from './index.ts'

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

test('ответ находится и тогда, когда задача повёрнута и цвета другие', async () => {
  const step = solves.find(({ ref }) => ref?.lesson === '1.18' && 'i' in ref && ref.i === 3)!
  const reply = await replyTo(step.position, step.answers, step.line[2]!.slice(1))
  expect(reply?.point).toBe(step.line[0]!.slice(1))
  for (const seed of [1, 2, 3, 4, 5, 6, 7]) {
    const { position, answers, line } = turnStep(step, seed)
    const turned = await replyTo(position, answers, line[2]!.slice(1))
    expect(turned).toEqual({ harm: reply!.harm, point: line[0]!.slice(1) })
  }
})
