import { readFileSync } from 'node:fs'
import { describe, expect, it, test } from 'vitest'
import { framesOf } from '../positions.ts'
import { pagesOf } from './books.ts'
import { BRIEFS, MIX } from './briefs.ts'
import { CHOICE, LINES } from './lessons/index.ts'
import { canPlay, gradeOf, judge, lettersAt, openingOf, type Turn, turnBack, turnMoves } from './line.ts'
import { mixFor } from './session.ts'

const TURNS: Turn[] = [0, 1, 2, 3, 4, 5, 6, 7]
/** Счёт в пользу чёрных после этих ходов: curriculum/corners/price.ts. */
const PRICES = JSON.parse(readFileSync('curriculum/corners/prices.json', 'utf8')) as Record<
  string,
  { score: number }
>
/** Сколько очков теряет ход по расчёту KataGo. */
function lossOf(setup: string, point: string): number {
  const [before, after] = [PRICES[setup], PRICES[`${setup} ${point}`]]
  if (!before || !after) throw new Error(`Не посчитано: ${setup} ${point}`)
  return Math.max(0, (before.score - after.score) * (setup.split(' ').length % 2 ? -1 : 1))
}

const parts = LINES.flatMap(({ id, parts }) => parts.map((part, i) => ({ name: `${id} ${i + 1}`, part })))
describe.each(parts)('линия $name', ({ part }) => {
  const line = part.moves.map(({ point }) => point)
  it.each(TURNS)('поворот %i: линию можно сыграть, пункт возвращается на место', (turn) => {
    expect(
      framesOf(openingOf(turnMoves(part.setup, turn), true), turnMoves(line.join(' '), turn)),
    ).toHaveLength(line.length + 1)
    for (const point of line) expect(turnBack(turnMoves(point, turn), turn)).toBe(point)
  })
  it('начинают чёрные, программа ставит не всю линию', () => {
    expect(part.setup.split(' ').length % 2).toBe(0)
    expect(part.given).toBeLessThanOrEqual(part.known)
    expect(part.known).toBeLessThan(line.length)
  })
  it('каждую ветку можно сыграть, и она узнаётся по первому ходу', () => {
    for (const own of part.branches) {
      const setup = [part.setup, ...line.slice(0, own.at)].join(' ')
      expect(framesOf(setup, own.moves)).toHaveLength(own.moves.split(' ').length + 1)
      // Две ветки могут начинаться одним ходом: узнаётся первая, буква общая.
      const first = own.moves.split(' ')[0]!
      expect(judge(part, own.at, first)).toHaveProperty('at', own.at)
      expect(lettersAt(part, own.at)[first]).toBeTruthy()
    }
    expect([judge(part, 0, line[0]!), judge(part, 0, 'K10')]).toEqual(['right', 'wrong'])
  })
  it('цены ходов сходятся с расчётом', () => {
    const claims = [
      ...part.moves.map(({ point, proof }, at) => ({ at, point, proof })),
      ...part.branches.map(({ at, moves, proof }) => ({ at, point: moves.split(' ')[0]!, proof })),
    ]
    for (const { at, point, proof } of claims) {
      const setup = [part.setup, ...line.slice(0, at)].join(' ')
      const said = Number(proof.katago!.split(/[;,] /)[0]!.split(' ').at(-1))
      expect(Math.abs(said - lossOf(setup, point)), `${setup}: ${point}`).toBeLessThan(0.35)
    }
  })
})

const questions = [...LINES.flatMap(({ slips, boards }) => [...slips, ...boards]), ...CHOICE.boards]
it.each(questions)('вопрос «$title»: есть хороший ход, все возможны, цены из расчёта', (question) => {
  const { setup, answers } = question
  expect(answers.some((own) => gradeOf(own) === 'good')).toBe(true)
  for (const { points, loss } of answers)
    for (const point of points.split(' ')) {
      expect(canPlay(setup, point), point).toBe(true)
      expect(Math.abs(loss - lossOf(setup, point)), `${setup}: ${point}`).toBeLessThan(0.35)
    }
})

test('цвета меняются местами, метки последнего хода до начала нет', () => {
  const [start] = framesOf(openingOf('Q16', true))
  expect([start!.black, start!.white]).toEqual([[], ['pd']])
})

test('у каждой мысли есть источник, а у книги название и страницы', () => {
  const thoughts = [...parts.flatMap(({ part }) => [...part.moves, ...part.branches]), ...CHOICE.points].map(
    ({ proof }) => proof,
  )
  for (const proof of thoughts) expect(proof.article ?? proof.book ?? proof.katago).toBeTruthy()
  for (const { book } of [...thoughts, ...questions.map(({ proof }) => proof)])
    if (book) for (const { pages } of pagesOf(book)) expect(pages).toMatch(/^\d/)
})

test('у каждого занятия из списка есть содержание, порядок тот же', () => {
  expect([...LINES, CHOICE].map(({ id }) => id)).toEqual(
    BRIEFS.map(({ id }) => id).filter((id) => id !== MIX),
  )
})

test('«Всё вместе»: каждый день двенадцать разных позиций, соседние из разных занятий', () => {
  for (let day = 20_000; day < 20_084; day++) {
    const items = mixFor(day)
    expect(items.filter(({ kind }) => kind === 'line')).toHaveLength(6)
    expect(new Set(items.map((own) => (own.kind === 'line' ? own.part : own.question))).size).toBe(12)
    items.slice(1).forEach(({ lesson }, i) => expect(lesson, `день ${day}`).not.toBe(items[i]!.lesson))
  }
})
