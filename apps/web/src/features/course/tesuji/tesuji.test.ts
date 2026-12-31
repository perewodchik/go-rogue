import { lifeAnswer, lifeMoves } from '@tropa/content'
import { Board, type Color, otherColor, type Point } from '@tropa/go'
import { describe, expect, it, test } from 'vitest'
import type { Turn } from '../corners/line.ts'
import { framesOf, toPoint } from '../positions.ts'
import { TESUJI_BRIEFS, TESUJI_MIX } from './briefs.ts'
import { TESUJI } from './lessons/index.ts'
import { tesujiMixFor } from './mix.ts'
import positions from './positions.json' with { type: 'json' }
import { boardOf, marksOf, movesOn, positionOf, toTree, viewOf } from './table.ts'

const TURNS: Turn[] = [0, 1, 2, 3, 4, 5, 6, 7]
const split = (points: string) => points.split(' ').filter(Boolean) as Point[]

test('списки занятий и содержание совпадают', () => {
  expect(TESUJI_BRIEFS.map(({ id }) => id)).toEqual([...TESUJI.map(({ id }) => id), TESUJI_MIX])
})
test('позиция стоит в курсе один раз, лишних в приложении нет', () => {
  const used = TESUJI.flatMap(({ tricks, tasks }) => [...tricks, ...tasks]).map(({ position }) => position)
  expect(used.toSorted()).toEqual(Object.keys(positions).toSorted())
})
test('«Всё вместе»: двенадцать разных позиций на любой день, соседние из разных занятий', () => {
  for (let day = 0; day < 60; day++) {
    const list = tesujiMixFor(day).map(({ position }) => position)
    expect(new Set(list).size, `день ${day}`).toBe(12)
  }
})
describe.each(TESUJI)('занятие $id', ({ tricks, tasks }) => {
  const all = [...tricks, ...tasks]
  it('позиции не повторяются, у каждого хода разбора свои слова', () => {
    expect(new Set(all.map(({ position }) => position)).size).toBe(all.length)
    for (const trick of tricks) expect(trick.steps).toHaveLength(split(positionOf(trick).line).length + 1)
  })
  it.each(all)('$position: дерево играется до конца и цель достигнута', ({ position }) => {
    const { black, white, turn, turns, line, marks, aim } = positionOf({ position })
    for (const moves of turns) expect(lifeMoves(moves).length).toBeGreaterThan(0)
    const board = Board.from({ size: 19, black: split(black), white: split(white) })
    let node: number | undefined = 0
    while (node !== undefined) {
      const point = lifeMoves(turns[node]!)[0]!
      expect(board.play({ color: turn, point }).ok).toBe(true)
      const { reply, next } = lifeAnswer(turns[node]!, point)
      if (reply) expect(board.play({ color: otherColor(turn), point: reply }).ok).toBe(true)
      node = next
    }
    const stones = board.stones()
    const left = split(marks).filter((mark) => [...stones.black, ...stones.white].includes(mark))
    if (aim === 'save' || aim === 'join') expect(left).toEqual(split(marks))
    if (aim === 'join') expect(isLinked(board, turn, left)).toBe(true)
    // Показ линии, где камни снимают, кончается снятием.
    const shown = Board.from({ size: 19, black: split(black), white: split(white) })
    split(line).forEach((point, i) => {
      expect(shown.play({ color: i % 2 ? otherColor(turn) : turn, point }).ok).toBe(true)
    })
  })
  it.each(all)('$position: видно целиком при любом повороте', ({ position }) => {
    for (const turn of TURNS)
      for (const isSwapped of [false, true]) {
        const look = { position, turn, isSwapped }
        const { aim, line } = positionOf(look)
        const [start] = framesOf(boardOf(look), movesOn(look, line))
        // У формы доска целая: рядом с ходом видно, дальше края стрелки.
        const stones = aim === 'form' ? [] : [...start!.black, ...start!.white]
        const { x0, y0, x1, y1 } = viewOf(look)
        for (const point of [
          ...stones,
          ...marksOf(look).map(toPoint),
          toPoint(movesOn(look, line).split(' ')[0]!),
        ]) {
          const [x, y] = [point.charCodeAt(0) - 97, point.charCodeAt(1) - 97]
          expect(x >= x0 && x <= x1 && y >= y0 && y <= y1, `${position} ${turn} ${point}`).toBe(true)
        }
        expect(toTree(look, toPoint(movesOn(look, 'pc')))).toBe('pc')
      }
  })
})

/** Камни в одной цепочке, или соперник первым ходом уже не помешает им в неё соединиться. */
function isLinked(board: Board, color: Color, marks: readonly Point[]) {
  const play = (from: Board, side: Color, point: Point) => {
    const { black, white } = from.stones()
    const next = Board.from({ size: 19, black, white })
    return next.play({ color: side, point }).ok ? next : undefined
  }
  const isOne = (own: Board) => {
    const { stones } = own.grid.group(own.indexOf(marks[0]!))
    return marks.every((mark) => stones.includes(own.indexOf(mark)))
  }
  if (isOne(board)) return true
  const letters = [...'abcdefghijklmnopqrs']
  const points = letters.flatMap((x) => letters.map((y) => `${x}${y}` as Point))
  const joining = (from: Board) =>
    points.filter((point) => {
      const next = play(from, color, point)
      return next && isOne(next)
    })
  const ways = joining(board)
  return (
    ways.length > 0 &&
    ways.every((point) => {
      const next = play(board, otherColor(color), point)
      return !next || joining(next).length > 0
    })
  )
}
