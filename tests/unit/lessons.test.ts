// Уроки, задачи и шаги совпадают с прототипом.
import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import {
  type Diagram,
  lessons,
  type LessonStep,
  positions,
  problemCounts,
  problems,
  program,
  sourceSteps,
} from '../../packages/content/src/index.ts'
import { readGolden } from '../support/golden.ts'
import { asBefore, isAdded, textNow } from '../support/added.ts'

/* eslint-disable @typescript-eslint/no-explicit-any -- данные прототипа без типов */
const box: any = {}
new Function('window', readFileSync('design/concepts/tropa/js/data/content.js', 'utf8'))(box)
const old = box.TropaContent
for (const { d } of old.lessons) for (const diagram of d) diagram.t = textNow(diagram.t)

const oldDiagram = (d: Diagram) => ({
  t: d.text,
  n: d.fragment ? 0 : d.size,
  b: d.black,
  w: d.white,
  l: Object.entries(d.labels).map(([point, text]) => `${point}:${text}`),
  m: d.marks,
  v: d.moves,
  ...(d.territory && { land: 1 }),
})

test('уроки', () => {
  const mine = lessons.map(({ id, title, skill, idea, diagrams, trap, sources }) => {
    return {
      id,
      t: title,
      skill,
      idea,
      d: diagrams.map(oldDiagram),
      trap: trap && oldDiagram(trap),
      src: sources,
    }
  })
  const known = new Set(old.lessons.map(({ id }: { id: string }) => id))
  expect(mine.filter(({ id }) => known.has(id))).toEqual(old.lessons)
  expect(mine.filter(({ id }) => !known.has(id) && !isAdded(id))).toEqual([])
})

test('задачи, позиции, программа', () => {
  const before = Object.entries(problems).filter(([lesson]) => !isAdded(lesson))
  const mine = before.map(([lesson, list]) => [
    lesson,
    list.map(({ id, size, black, white, line, alternatives, task, source }) => {
      return { id, n: size, b: black, w: white, v: line, alt: alternatives, task, src: source }
    }),
  ])
  expect(Object.fromEntries(mine)).toEqual(old.pick)
  expect(positions).toEqual(old.drills)
  expect(problemCounts).toEqual(old.topics)
  const wasReady = new Set(old.lessons.map(({ id }: { id: string }) => id))
  const stages = program.map(({ number, title, exam, kyu, sections }) => ({
    n: number,
    t: title,
    exam,
    kyu,
    sections: sections.map((section) => ({
      t: section.title,
      l: section.lessons.map(({ id, title, ready }) => [
        id,
        title,
        ready && !(isAdded(id) && !wasReady.has(id)) ? 1 : 0,
      ]),
    })),
  }))
  expect(stages).toEqual(old.program)
})

/** Шаг в виде, где поля старого и нового сведены к одному: положение камней, решение, слова. */
function essence(step: LessonStep) {
  const { position: at, ref } = step
  const { n, b, w, l, m } = oldDiagram(at)
  const common = { kind: step.kind, n, b, w, l, m, ref }
  if (step.kind === 'show') return { ...common, text: at.text, v: at.moves, trap: !!step.trap }
  if (step.kind === 'solve') {
    const { line, alternatives, answers, task, goal } = step
    return { ...common, v: line, alt: alternatives, who: answers, task, goal }
  }
  if (step.kind === 'dead') return { ...common, dead: step.dead, ask: step.question, why: step.explanation }
  const { before, question, options, right, explanation } = step
  return { ...common, play: before, ask: question, opts: options, right, why: explanation }
}
function oldEssence(s: any) {
  const { kind, d, fix: ref } = s
  const common = { kind, n: d.n, b: d.b, w: d.w, l: d.l, m: d.m, ref }
  if (kind === 'show') return { ...common, text: textNow(s.text), v: d.v, trap: !!s.trap }
  if (kind === 'solve')
    return { ...common, v: d.v, alt: s.alt ?? [], who: d.who || d.v[0][0], task: s.task, goal: d.goal }
  if (kind === 'dead') return { ...common, dead: s.dead, ask: s.ask, why: s.why }
  return { ...common, play: s.play ?? [], ask: s.ask, opts: s.opts, right: s.right, why: s.why }
}

test.each(readGolden<{ id: string; steps: any[] }[]>('lesson-steps'))('шаги урока $id', ({ id, steps }) => {
  const lesson = lessons.find((one) => one.id === id)!
  expect(asBefore(id, sourceSteps(lesson), steps).map(essence)).toEqual(steps.map(oldEssence))
})
