import { expect, test } from 'vitest'
import { inOrder } from './numbers.ts'

const run = (items: string[], known: string[]) => {
  const problems: string[] = []
  const order = inOrder(
    items,
    known,
    (name) => name,
    'урок',
    (problem) => problems.push(problem),
  )
  return { order, known, problems }
}

test('задача, вставленная в середину, получает следующий номер и не сдвигает старые', () => {
  const { order, known, problems } = run(['a', 'new', 'b'], ['a', 'b'])
  expect(order).toEqual(['a', 'b', 'new'])
  expect(known).toEqual(['a', 'b', 'new'])
  expect(problems).toEqual([])
})

test('убрать задачу нельзя: её номер есть у игроков', () => {
  expect(run(['b'], ['a', 'b']).problems[0]).toContain('номер 0 занимала «a»')
})
