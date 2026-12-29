// Ходы записаны как на доске с координатами, а доска ждёт пункты двумя буквами.
import { Board, type Color, coordsOf, type Move, type Point, pointAt } from '@tropa/go'

const SIZE = 19
/** Буквы I на доске нет: её путают с единицей. */
const COLUMNS = 'ABCDEFGHJKLMNOPQRST'

export const toPoint = (name: string): Point =>
  pointAt(COLUMNS.indexOf(name[0]!), SIZE - Number(name.slice(1)))

/** Пункт доски обратно в запись с координатами: 'pd' это Q16. */
export function nameOf(point: Point): string {
  const [x, y] = coordsOf(point)
  return `${COLUMNS[x]}${SIZE - y}`
}

export interface Frame {
  black: Point[]
  white: Point[]
  /** Нет: начальная позиция рисунка. */
  move?: { point: Point; color: Color }
}
const PASS = '-'
const split = (moves: string) => moves.split(' ').filter(Boolean)
/** Последний камень до начала показа. Нет: доска пустая или камни просто расставлены. */
export function lastPoint(setup: string): Point | null {
  const last = split(setup).at(-1)
  return last && last !== PASS ? toPoint(last) : null
}

/** Чей ход после этих ходов. */
export const turnAfter = (setup: string): Color => (split(setup).length % 2 ? 'W' : 'B')

/** Позиция рисунка и доска после каждого показанного хода. */
export function framesOf(setup: string, line = ''): Frame[] {
  const board = Board.from({ size: SIZE, black: [], white: [] })
  const before = split(setup)
  const colorAt = (i: number): Color => (i % 2 ? 'W' : 'B')
  const play = (name: string, i: number): Move & { point: Point } => {
    const move = { color: colorAt(i), point: toPoint(name) }
    if (!board.play(move).ok) throw new Error(`Так пойти нельзя: ${name}`)
    return move
  }
  before.forEach((name, i) => name !== PASS && play(name, i))
  const names = split(line)
  return [
    board.stones(),
    ...names.map((name, i) => {
      const move = play(name, before.length + i)
      return { ...board.stones(), move }
    }),
  ]
}
