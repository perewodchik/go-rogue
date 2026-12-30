import { describe, expect, it, test } from 'vitest'
import { POSITIONS } from '../../../../../../curriculum/shapes/positions.ts'
import { pagesOf } from '../corners/books.ts'
import type { Turn } from '../corners/line.ts'
import { framesOf, toPoint } from '../positions.ts'
import { keyMove, lettersOn, wholeSetup } from './board.ts'
import { SHAPE_BRIEFS, SHAPES_MIX } from './briefs.ts'
import { SHAPES, WHERE } from './lessons/index.ts'
import { boardOf, movesOn, pointBack, positionOf, reasonOf, statusOf } from './shape.ts'
import { PROBLEMS } from './problems.ts'
import { shapeMixFor, shapesFor } from './session.ts'

const TURNS: Turn[] = [0, 1, 2, 3, 4, 5, 6, 7]

describe.each(SHAPES)('занятие $id', ({ forms, pairs, quiz, prove, sources }) => {
  it('позиции посчитаны и ставятся на доску вместе с показом', () => {
    for (const look of [...forms, ...pairs, ...quiz, ...prove]) {
      const { who, line } = reasonOf(look)
      expect(framesOf(boardOf(look, who), line).length, look.position).toBeGreaterThan(0)
    }
    for (const { position, shows } of forms)
      for (const { line } of shows) {
        const { foeLine, ownLine } = positionOf({ position })
        if (line) expect(line === 'foe' ? foeLine : ownLine, `${position}: показ`).not.toBe('')
      }
  })
  it('шесть вопросов и четыре позиции на доске, у похожих ответы разные', () => {
    expect([quiz.length, prove.length]).toEqual([6, 4])
    for (const pair of pairs) expect(statusOf({ position: pair.before })).not.toBe(statusOf(pair))
  })
  it('доигрывают там, где ход нужен, остальное решено и без него', () => {
    for (const { position, side } of prove) {
      const { status, goal } = positionOf({ position })
      if (goal) expect(goal, position).toBe(side === 'own' ? 'live' : 'kill')
      else expect(['alive', 'dead'], position).toContain(status)
    }
  })
  it('у каждой формы есть источник', () => {
    for (const { proof } of [
      ...forms,
      ...sources.filter(({ name }) => !name).map(({ article, book }) => ({ proof: { article, book } })),
    ]) {
      expect(proof.article ?? proof.book).toBeTruthy()
      if (proof.book) expect(pagesOf(proof.book)[0]!.name).toBeTruthy()
    }
  })
})

test('ответы в приложении те же, что посчитал curriculum/shapes', () => {
  for (const { id, status } of POSITIONS) expect(statusOf({ position: id }), id).toBe(status)
})
test.each(TURNS)('поворот %i: пункт возвращается на место', (turn) => {
  for (const point of ['pa', 'sc', 'jb'] as const)
    expect(pointBack({ position: 'l', turn }, toPoint(movesOn({ position: 'l', turn }, point)))).toBe(point)
})

describe.each(WHERE.boards.map((board, i) => ({ board, i })))('доска $i', ({ board }) => {
  const { groups, answer } = board
  it('камни не налезают друг на друга, буквы на разных пустых пунктах', () => {
    const setup = wholeSetup(board)
    const move = keyMove(board)
    expect(framesOf(setup, move)).toHaveLength(move ? 2 : 1)
    const letters = lettersOn(board)
    expect(Object.values(letters)).toEqual(['A', 'B', 'C'])
    for (const name of Object.keys(letters)) expect(setup.split(' ')).not.toContain(name)
  })
  it('очередь решает только у верной группы', () => {
    const spots = groups.flatMap((look, group) => (['turn', 'ko'].includes(statusOf(look)) ? [group] : []))
    expect(spots).toEqual(answer === undefined ? [] : [answer])
  })
})

test('у каждого занятия про формы есть задачи, номера из книги и не повторяются', () => {
  expect(Object.keys(PROBLEMS)).toEqual(SHAPES.map(({ id }) => id))
  const numbers = Object.values(PROBLEMS).flatMap((groups) => groups.flatMap((own) => own.numbers))
  expect(new Set(numbers).size).toBe(numbers.length)
  for (const n of numbers) expect(n >= 1 && n <= 900, `${n}`).toBe(true)
})
test('списки занятий и содержание совпадают', () => {
  expect(SHAPE_BRIEFS.map(({ id }) => id)).toEqual([...SHAPES.map(({ id }) => id), WHERE.id, SHAPES_MIX])
})
test('«Всё вместе»: семь позиций узнать, пять доиграть, занятия не повторяются подряд', () => {
  for (let day = 0; day < 30; day++) {
    const items = shapeMixFor(day)
    expect(items.filter(({ kind }) => kind === 'status')).toHaveLength(7)
    expect(items.filter(({ kind }) => kind === 'prove')).toHaveLength(5)
    for (const [i, { lesson }] of items.entries()) expect(items[i + 1]?.lesson).not.toBe(lesson)
  }
})
test('повторение: по три формы занятия, завтра другие', () => {
  const names = (day: number) =>
    shapesFor(['second-line'], day).map((item) => item.kind === 'status' && item.quiz.position)
  expect(names(1)).toHaveLength(3)
  expect(names(1)).not.toEqual(names(2))
})
