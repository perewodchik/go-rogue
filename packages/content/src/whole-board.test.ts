// Позиции уроков и задач перенесены на целую доску: правила говорят о них то же, что в материалах.
import { type Board, coordsOf, enclosedLand, type Point, replay } from '@tropa/go'
import { expect, test } from 'vitest'
import { lessons, problems, toMove } from './index.ts'
import { type LessonStep, lessonSteps, problemSteps, sourceProblems, sourceSteps } from './steps.ts'
import type { MoveText } from './types.ts'
import { pointsOf, SMALL } from './whole-board.ts'

const pairs = [
  ...lessons.map((lesson) => ({ id: lesson.id, before: sourceSteps(lesson), after: lessonSteps(lesson) })),
  ...Object.keys(problems).map((id) => ({
    id: `задачи ${id}`,
    before: sourceProblems(id),
    after: problemSteps(id),
  })),
].flatMap(({ id, before, after }) =>
  before.map((step, i) => ({ name: `${id}, ${i + 1}`, before: step, after: after[i]! })),
)
const isMoved = ({ before, after }: (typeof pairs)[number]) => before.position.size !== after.position.size
const moved = pairs.filter(isMoved)

/** Куда ушёл каждый пункт шага. */
const mapOf = (before: LessonStep, after: LessonStep) => {
  const [from, to] = [pointsOf(before), pointsOf(after)]
  return new Map(from.map((point, i) => [point, to[i]!]))
}
/** Все ветки: решение, другие решения, ходы показа, ходы до вопроса. */
const branches = (step: LessonStep): MoveText[][] => [
  step.position.moves,
  ...(step.kind === 'solve' ? [step.line, ...step.alternatives] : []),
  ...(step.kind === 'choice' ? [step.before] : []),
]
/** Что говорят правила о доске: у каждого камня его группа и сколько у неё дыханий. */
const factsOf = (board: Board, name: (point: Point) => Point) => {
  const { black, white } = board.stones()
  const stones = [...black, ...white].map((point) => [
    name(point),
    board.at(point),
    board.group(point).map(name).sort().join(' '),
    board.liberties(point).length,
  ])
  return stones.map(String).sort()
}

test('на 13×13 перешло всё, где не нужна большая доска', () => {
  expect(moved.length).toBeGreaterThan(300)
  for (const { name, after } of moved) expect(after.position.size, name).toBe(SMALL)
  // Кусок доски остался только там, где урок о чтении таких кусков.
  expect(pairs.filter(({ after }) => after.position.part).map(({ name }) => name)).toEqual(['0.14, 3'])
})

test('остальные шаги не изменились', () => {
  for (const { before, after } of pairs.filter((pair) => !isMoved(pair))) {
    const { part: _, window: __, ...position } = after.position
    expect({ ...after, position }).toEqual(before)
  }
})

test.each(moved)('$name: те же дыхания, снятые камни, запреты и слова', ({ before, after }) => {
  const map = mapOf(before, after)
  const name = (point: Point) => map.get(point)!
  expect(new Set(map.values()).size).toBe(map.size)
  const lines = branches(after)
  for (const [i, line] of branches(before).entries()) {
    expect(lines[i]!.map((move) => move[0])).toEqual(line.map((move) => move[0]))
    const [old, now] = [replay(before.position, []), replay(after.position, [])]
    expect(factsOf(now, (point) => point)).toEqual(factsOf(old, name))
    for (const [k, move] of line.entries()) {
      const [was, is] = [old.play(toMove(move)), now.play(toMove(lines[i]![k]!))]
      expect(is).toEqual(was.ok ? { ok: true, captured: is.ok ? is.captured : [] } : was)
      if (was.ok && is.ok) expect([...is.captured].sort()).toEqual(was.captured.map(name).sort())
      expect(!!now.ko).toBe(!!old.ko)
      expect(factsOf(now, (point) => point)).toEqual(factsOf(old, name))
    }
  }
  const { labels, marks, text, territory } = before.position
  expect(after.position.marks).toEqual(marks.map(name))
  expect(after.position.labels).toEqual(
    Object.fromEntries(Object.entries(labels).map(([point, label]) => [name(point), label])),
  )
  expect(after.position.text).toBe(text)
  expect(after.ref).toEqual(before.ref)
  if (before.kind === 'dead') expect(after).toMatchObject({ dead: before.dead.map(name) })
  if (territory)
    for (const color of ['B', 'W'] as const)
      expect(enclosedLand(replay(after.position, []))[color]).toHaveLength(
        enclosedLand(replay(before.position, []))[color].length,
      )
})

/** Два примера висят посреди доски: край ни при чём, их только сдвинули ближе друг к другу. */
const HANGING = ['0.04, 1', '0.11, 2', '0.11, 4']
test.each(moved.filter(({ name, before }) => !before.position.fragment && !HANGING.includes(name)))(
  '$name: край остался краем, угол углом',
  ({ before, after }) => {
    for (const [was, is] of mapOf(before, after))
      for (const axis of [0, 1]) {
        const [at, now] = [coordsOf(was)[axis]!, coordsOf(is)[axis]!]
        if (at < 3) expect(now).toBe(at)
        if (at > 15) expect(now).toBe(at - 6)
        if (at >= 3 && at <= 15) expect(now > 0 && now < 12).toBe(true)
      }
  },
)

test('в словах перенесённых шагов нет координат: они бы сбились', () => {
  for (const { name, after } of moved) {
    const { ref: _, position, ...words } = after
    const said = Object.entries(words).filter(([key]) =>
      ['task', 'goal', 'question', 'explanation'].includes(key),
    )
    expect(JSON.stringify([position.text, said]), name).not.toMatch(/\b[A-HJ-T]1?\d\b/)
  }
})
