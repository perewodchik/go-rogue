import { expect, test } from 'vitest'
import type { Diagram, Lesson } from '../src/types.ts'
import { toJson } from './json.ts'
import { verifyLessons, verifyLine } from './verify.ts'

const position: Diagram = {
  text: '',
  size: 5,
  black: ['ba', 'ab'],
  white: [],
  moves: [],
  labels: {},
  marks: [],
}
function complaints(run: (report: (problem: string) => void) => void): string[] {
  const list: string[] = []
  run((problem) => list.push(problem))
  return list
}

test('невозможные позиции и ходы не проходят', () => {
  expect(complaints((report) => verifyLine('тест', position, ['Waa'], report))).toEqual([
    'тест: ход 1 Waa невозможен (suicide)',
  ])
  expect(complaints((report) => verifyLine('тест', position, ['Bba'], report))[0]).toContain('taken')
  expect(complaints((report) => verifyLine('тест', position, ['Bzz'], report))[0]).toContain('мимо доски')
  const caught = { ...position, white: ['aa'] }
  expect(complaints((report) => verifyLine('тест', caught, [], report))[0]).toContain('нет дыханий')
})

test('у вопроса должен быть верный ответ', () => {
  const step = {
    kind: 'choice',
    position,
    before: [],
    question: '',
    options: ['да'],
    right: 1,
    explanation: '',
  }
  const lesson = { id: 'x', diagrams: [], trap: null, checks: [], extras: [step] } as unknown as Lesson
  expect(complaints((report) => verifyLessons([lesson], report))).toEqual([
    'урок x, шаг 0: нет верного ответа',
  ])
})

test('JSON читается обратно без потерь и держит ширину', () => {
  const value = {
    a: Array.from({ length: 80 }, (_, i) => `p${i}`),
    b: { c: 'текст '.repeat(30) },
    d: null,
    e: [],
    f: {},
  }
  const text = toJson(value)
  expect(JSON.parse(text)).toEqual(value)
  expect(text.split('\n').filter((line) => line.length > 110 && !line.includes('текст'))).toEqual([])
})
