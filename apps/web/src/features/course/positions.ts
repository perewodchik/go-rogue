// Ходы записаны как на доске с координатами, а доска ждёт пункты двумя буквами.
import { Board, type Color, coordsOf, type Move, type Point, pointAt } from '@tropa/go'

const SIZE = 19
/** Буквы I на доске нет: её путают с единицей. */
const COLUMNS = 'ABCDEFGHJKLMNOPQRST'

export const pointOn = (size: number, name: string): Point =>
  pointAt(COLUMNS.indexOf(name[0]!), size - Number(name.slice(1)))
export const toPoint = (name: string): Point => pointOn(SIZE, name)

/** Пункт доски обратно в запись с координатами: 'pd' это Q16. */
export function nameOn(size: number, point: Point): string {
  const [x, y] = coordsOf(point)
  return `${COLUMNS[x]}${size - y}`
}
export const nameOf = (point: Point): string => nameOn(SIZE, point)

export interface Frame {
  black: Point[]
  white: Point[]
  /** Нет: начальная позиция рисунка. */
  move?: { point: Point; color: Color }
}
const PASS = '-'
const split = (moves: string) => moves.split(' ').filter(Boolean)
/** Последний камень до начала показа. Нет: доска пустая или камни просто расставлены. */
export function lastPoint(setup: string, size = SIZE): Point | null {
  const last = split(setup).at(-1)
  return last && last !== PASS ? pointOn(size, last) : null
}

/** Чей ход после этих ходов. */
export const turnAfter = (setup: string): Color => (split(setup).length % 2 ? 'W' : 'B')

/** Позиция рисунка и доска после каждого показанного хода. */
export function framesOf(setup: string, line = '', size = SIZE): Frame[] {
  const board = Board.from({ size, black: [], white: [] })
  const before = split(setup)
  const colorAt = (i: number): Color => (i % 2 ? 'W' : 'B')
  const play = (name: string, i: number): Move & { point: Point } => {
    const move = { color: colorAt(i), point: pointOn(size, name) }
    if (!board.play(move).ok) throw new Error(`Так пойти нельзя: ${name}`)
    return move
  }
  before.forEach((name, i) => name !== PASS && play(name, i))
  const names = split(line)
  return [
    board.stones(),
    ...names.map((name, i) => {
      if (name === PASS) return board.stones()
      const move = play(name, before.length + i)
      return { ...board.stones(), move }
    }),
  ]
}
