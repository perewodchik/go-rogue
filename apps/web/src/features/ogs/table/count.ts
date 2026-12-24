// Подсчёт на доске: мёртвые отмечены крестиком, чьё место, видно сразу.
import { type Board, type Color, colorOf, type Point } from '@tropa/go'
import type { TableController } from '../../../table/index.ts'

/** OGS отмечает и пустые ничьи пункты: крестика на них нет, но и очков тоже. */
export function showCount(table: TableController, board: Board, removed: readonly Point[]): void {
  const dead = removed.filter((point) => board.at(point))
  const nobodys = new Set(removed.filter((point) => !board.at(point)))
  const final = board.copy()
  final.remove(dead)
  const owner = final.grid.area()
  const of = (color: Color) =>
    board.points().filter((point) => colorOf(owner[board.indexOf(point)]) === color && !nobodys.has(point))
  table.territory({ B: of('B'), W: of('W') })
  table.marks(dead.map((point) => ({ point, kind: 'cross' })))
}
