// Позиции после каждого хода. При шаге назад снятые камни возвращаются на место.
import type { Mark } from '@tropa/board'
import { type Diagram, toMove } from '@tropa/content'
import { Board, type Color, type Point } from '@tropa/go'
import { marksOf } from '../../../table/index.ts'

export interface Frame {
  stones: ReadonlyMap<Point, Color>
  /** Каким ходом поставлен камень. Снятых здесь нет. */
  numbers: ReadonlyMap<Point, number>
  /** Что снял этот ход. */
  gone: Point[]
  /** Нет: начальная позиция. */
  move?: { color: Color; point: Point | null }
}

export function framesOf(diagram: Diagram): Frame[] {
  const board = Board.from(diagram)
  const frames: Frame[] = [{ stones: stonesOf(board), numbers: new Map(), gone: [] }]
  diagram.moves.map(toMove).forEach((move, i) => {
    const before = frames[i]!
    board.play(move)
    const stones = stonesOf(board)
    const numbers = new Map([...before.numbers].filter(([point]) => stones.has(point)))
    if (move.point) numbers.set(move.point, i + 1)
    const gone = [...before.stones.keys()].filter((point) => !stones.has(point))
    frames.push({ stones, numbers, gone, move })
  })
  return frames
}
function stonesOf(board: Board): Map<Point, Color> {
  const { black, white } = board.stones()
  return new Map([...black.map((point) => [point, 'B'] as const), ...white.map((p) => [p, 'W'] as const)])
}

/** Номера сыгранных ходов стоят на камнях, будущих на пустых пунктах, как в печатной книге. */
export function marksAt(diagram: Diagram, frames: Frame[], at: number, withNumbers: boolean): Mark[] {
  const now = frames[at]!
  const marks = new Map<Point, Mark>()
  const add = (mark: Mark) => marks.has(mark.point) || marks.set(mark.point, mark)
  const number = (point: Point, n: number): Mark => ({ point, kind: 'text', text: String(n) })
  // Метка рисунка видна, пока на её пункте ничего не изменилось.
  const own = marksOf(diagram).filter(({ point }) => now.stones.get(point) === frames[0]!.stones.get(point))
  if (withNumbers) now.numbers.forEach((n, point) => add(number(point, n)))
  own.filter(({ kind }) => kind === 'text').forEach(add)
  if (withNumbers)
    frames.slice(at + 1).forEach(({ move }, i) => {
      if (move?.point && !now.stones.has(move.point)) add(number(move.point, at + 1 + i))
    })
  own.forEach(add)
  const last = now.move?.point
  if (!withNumbers && last && now.stones.has(last)) add({ point: last, kind: 'last' })
  return [...marks.values()]
}
