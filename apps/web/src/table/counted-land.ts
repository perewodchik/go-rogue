import type { Territory } from '@tropa/board'
import {
  type Block,
  blocksOf,
  type Board,
  type Color,
  coordsOf,
  type Counting,
  type Point,
  score,
} from '@tropa/go'

/** Земля обеих сторон кусками: в каждом стоит, сколько в нём очков. Мёртвые камни уже сняты. */
export function countedLand(board: Board, counting: Counting): Territory {
  const blocks = blocksOf(board, counting)
  const of = (color: Color) => blocks.flatMap((block) => (block.color === color ? block.points : []))
  return {
    B: of('B'),
    W: of('W'),
    sums: blocks.map((block) => ({
      point: heartOf(board, block),
      color: block.color,
      count: block.points.length,
    })),
  }
}

/** Числа в кусках, на которые урок режет землю. */
export function partSums(board: Board, parts: Record<Point, number>): NonNullable<Territory['sums']> {
  const land = score(board, [], 0).territory
  const colorAt = (point: Point): Color => board.at(point) ?? (land.B.includes(point) ? 'B' : 'W')
  return Object.entries(parts).map(([point, count]) => ({ point, color: colorAt(point), count }))
}

/** Пункт для числа: ближе к середине куска и, если есть куда, не на камне. */
function heartOf(board: Board, { points }: Block): Point {
  const empty = points.filter((point) => !board.at(point))
  const places = (empty.length ? empty : points).map((point) => ({ point, at: coordsOf(point) }))
  const middle = (axis: 0 | 1) => places.reduce((sum, { at }) => sum + at[axis], 0) / places.length
  const [x, y] = [middle(0), middle(1)]
  const away = ([u, v]: readonly [number, number]) => (u - x) ** 2 + (v - y) ** 2
  return places.reduce((best, place) => (away(place.at) < away(best.at) ? place : best)).point
}
