import { type Board, type Color, coordsOf, type Point, pointAt } from '@tropa/go'

const SIDES = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const

/** Соседние пункты по линиям. */
export function neighbours(board: Board, point: Point): Point[] {
  const [x, y] = coordsOf(point)
  const inside = (at: number) => at >= 0 && at < board.size
  return SIDES.map(([dx, dy]) => [x + dx, y + dy] as const)
    .filter(([x, y]) => inside(x) && inside(y))
    .map(([x, y]) => pointAt(x, y))
}
export const inAtari = (board: Board, point: Point): boolean => board.liberties(point).length === 1
/** Есть ли рядом камни этого цвета, которым остался один ход до снятия. */
export const threatens = (board: Board, point: Point, color: Color): boolean =>
  neighbours(board, point).some((near) => board.at(near) === color && inAtari(board, near))
export const groupsAmong = (board: Board, points: Point[]): number =>
  new Set(points.map((point) => board.group(point).sort()[0])).size
