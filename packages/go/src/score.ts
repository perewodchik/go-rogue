// Подсчёт по площади: пустые пункты своего цвета, свои камни на доске и коми белым.
import type { Board } from './board.ts'
import { colorOf } from './board.ts'
import { EMPTY } from './grid.ts'
import type { Color, Point } from './types.ts'

/** Имена полей такие же, как в ответах сервера и в сохранённых партиях. */
export interface Tally {
  /** Окружённые пустые пункты. */
  land: number
  /** Живые камни на доске. */
  st: number
  komi: number
  all: number
}
export interface Score {
  B: Tally
  W: Tally
  /** Пустые пункты каждого цвета, когда мёртвые уже сняты. */
  territory: Record<Color, Point[]>
}

export function score(board: Board, dead: Iterable<Point>, komi: number): Score {
  const final = board.copy()
  final.remove(dead)
  const { grid } = final
  const owner = grid.area()
  const result: Score = {
    B: { land: 0, st: 0, komi: 0, all: 0 },
    W: { land: 0, st: 0, komi, all: 0 },
    territory: { B: [], W: [] },
  }
  for (const at of grid.points()) {
    const color = colorOf(owner[at])
    if (!color) continue
    if (grid.cells[at] !== EMPTY) result[color].st++
    else {
      result[color].land++
      result.territory[color].push(final.pointOf(at)!)
    }
  }
  for (const color of ['B', 'W'] as const) {
    const tally = result[color]
    tally.all = tally.land + tally.st + tally.komi
  }
  return result
}

/**
 * Территория для диаграмм: пустые места, которые окружил один цвет.
 * Открытое поле, больше двух пятых доски, не считаем.
 */
export function enclosedLand(board: Board): Record<Color, Point[]> {
  const { grid } = board
  const owner = grid.area()
  const land: Record<Color, Point[]> = { B: [], W: [] }
  const visited = new Set<number>()
  for (const at of grid.points()) {
    const color = colorOf(owner[at])
    if (grid.cells[at] !== EMPTY || visited.has(at) || !color) continue
    const { region } = grid.emptyRegion(at)
    for (const next of region) visited.add(next)
    if (region.length < grid.size ** 2 * 0.4) land[color].push(...board.names(region))
  }
  return land
}
