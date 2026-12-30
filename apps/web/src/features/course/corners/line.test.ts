import { readFileSync } from 'node:fs'
import { describe, expect, it, test } from 'vitest'
import { framesOf } from '../positions.ts'
import { pagesOf } from './books.ts'
import { BRIEFS, MIX } from './briefs.ts'
import { CHOICE, LINES } from './lessons/index.ts'
import { canPlay, gradeOf, judge, lettersOf, openingOf, type Turn, turnBack, turnMoves } from './line.ts'
import { mixFor } from './session.ts'

const TURNS: Turn[] = [0, 1, 2, 3, 4, 5, 6, 7]
/** Счёт в пользу чёрных после этих ходов: curriculum/corners/price.ts. */
const PRICES = JSON.parse(readFileSync('curriculum/corners/prices.json', 'utf8')) as Record<
  string,
  { score: number; best: string }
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
  const beforeAt = (at: number) => [part.setup, ...line.slice(0, at)].join(' ')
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
      expect(judge(part, own.at, own.moves.split(' ')[0]!)).toBe(own)
      for (const { moves } of own.ways ?? [])
        expect(framesOf(`${setup} ${own.moves}`, moves)).toHaveLength(moves.split(' ').length + 1)
    }
    expect([judge(part, 0, line[0]!), judge(part, 0, 'K10')]).toEqual(['right', 'wrong'])
  })
  it('у каждого варианта в списке свой ход и своя буква', () => {
    const lists = [
      ...[...line.keys()].map((at) => part.branches.filter((own) => own.at === at)),
      ...part.branches.map(({ ways = [] }) => ways),
    ]
    for (const ways of lists) expect(Object.keys(lettersOf(ways))).toHaveLength(ways.length)
  })
  it('сказано, почему вариант кончился, и совет KataGo из расчёта', () => {
    expect(part.end.proof.article).toBeTruthy()
    const told = /KataGo советует (\w+)/.exec(part.end.text)?.[1]
    if (told) expect(PRICES[beforeAt(line.length)]!.best).toBe(told)
  })
  it('цены ходов сходятся с расчётом', () => {
    const claims = [
      ...part.moves.map(({ point, proof }, at) => ({ setup: beforeAt(at), moves: point, proof })),
      ...part.branches.flatMap(({ at, moves, proof, ways = [] }) => [
        { setup: beforeAt(at), moves, proof },
        ...ways.map((way) => ({ ...way, setup: `${beforeAt(at)} ${moves}` })),
      ]),
    ]
    for (const { setup, moves, proof } of claims) {
      const point = moves.split(' ')[0]!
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
  const thoughts = [
    ...parts.flatMap(({ part }) => [...part.moves, ...part.branches]),
    ...parts.flatMap(({ part }) => part.branches.flatMap(({ ways = [] }) => ways)),
    ...parts.map(({ part }) => part.end),
    ...CHOICE.points,
  ].map(({ proof }) => proof)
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
