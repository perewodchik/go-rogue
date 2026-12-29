// Что нарисовать на доске анализа: метки, номера, земля и лучшие ходы.
import type { Mark, Territory } from '@tropa/board'
import type { Reading } from '@tropa/engine'
import { type Board, coordsOf, enclosedLand, type Point, pointAt } from '@tropa/go'
import { pathTo, ROOT, type Tree, twigAt } from './tree.ts'

/** Насколько ход хуже лучшего, в очках: такой же хороший, чуть хуже, заметно хуже. */
const GRADES = [
  { upTo: 1, color: '#17805a' },
  { upTo: 3, color: '#a86a00' },
  { upTo: Infinity, color: '#c22f49' },
]

export function bestMarks({ moves }: Reading): Mark[] {
  return moves.map(({ point, lost }, i) => ({
    ...{ point, kind: 'badge' },
    // Целые очки: точнее малая сеть не видит, а на 19×19 дроби и не прочитать.
    text: i ? (Math.round(lost) ? `−${Math.round(lost)}` : '0') : '★',
    color: GRADES.find(({ upTo }) => lost < upTo)!.color,
  }))
}

interface Shown {
  tree: Tree
  at: number
  board: Board
  /** Метки рисунка: они о начальной позиции. */
  marks: readonly Mark[]
  hasNumbers: boolean
}
/** Последний ход, номера своих ходов и буквы. На одном пункте одна метка. */
export function marksAt({ tree, at, board, marks, hasNumbers }: Shown): Mark[] {
  const found = new Map<Point, Mark>()
  const { move, letters = {} } = twigAt(tree, at)
  if (at === ROOT) for (const mark of marks) found.set(mark.point, mark)
  if (move?.point) found.set(move.point, { point: move.point, kind: 'last' })
  if (hasNumbers)
    pathTo(tree, at)
      .filter((id) => !twigAt(tree, id).isGiven)
      .forEach((id, i) => {
        const { point, color } = twigAt(tree, id).move!
        if (point && board.at(point) === color) found.set(point, { point, kind: 'text', text: String(i + 1) })
      })
  for (const [point, text] of Object.entries(letters)) found.set(point, { point, kind: 'text', text })
  return [...found.values()]
}

/** Уже окружённое: видно и без компьютера. */
export function enclosedAt(board: Board): Territory {
  return enclosedLand(board)
}

/** Увереннее этого чужой камень на своей земле считаем мёртвым. */
const DEAD = 0.4

/** stale: оценка прошлого хода, пока новая считается. Новый камень ею не перечёркиваем. */
export function landOf({ owner }: Reading, board: Board, stale: boolean): Territory {
  const shares = new Map<Point, number>()
  owner.forEach((share, i) => {
    const point = pointAt(i % board.size, Math.floor(i / board.size))
    const owner = share > 0 ? 'B' : 'W'
    const stone = board.at(point)
    if (!stone || (!stale && stone !== owner && Math.abs(share) >= DEAD)) shares.set(point, share)
  })
  return { B: [], W: [], shares }
}

/**
 * Метка и квадратик земли на одном пункте не читаются, остаётся одно. На мёртвом камне важнее,
 * что он мёртвый, поэтому номера на нём нет. Последний ход, буква и лучший ход важнее земли.
 */
export function apart(
  marks: readonly Mark[],
  land: Territory | null,
  board: Board,
): { marks: Mark[]; land: Territory | null } {
  if (!land) return { marks: [...marks], land }
  const { shares } = land
  const isNumber = (mark: Mark) => mark.kind === 'text' && /^\d+$/.test(mark.text)
  const kept = marks.filter((mark) => !(isNumber(mark) && board.at(mark.point) && shares?.has(mark.point)))
  const taken = new Set(kept.map(({ point }) => point))
  const free = (points: readonly Point[]) => points.filter((point) => !taken.has(point))
  return {
    marks: kept,
    land: {
      ...{ ...land, B: free(land.B), W: free(land.W) },
      ...(shares && { shares: new Map([...shares].filter(([point]) => !taken.has(point))) }),
    },
  }
}

/** Счёт конченной партии: каждый пункт чей-то, спорные ничьи. Чёрные впереди, если больше нуля. */
export function finalLead({ owner }: Reading, komi: number): number {
  const points = owner.reduce((sum, share) => sum + (Math.abs(share) < DEAD ? 0 : Math.sign(share)), 0)
  return points - komi
}

/** Соседний пункт для метки с клавиатуры. Нет метки: начинаем с середины. */
export function moveCursor(
  from: Point | null,
  [dx, dy]: readonly [number, number],
  view: {
    x0: number
    y0: number
    x1: number
    y1: number
  },
): Point {
  if (!from) return pointAt(Math.round((view.x0 + view.x1) / 2), Math.round((view.y0 + view.y1) / 2))
  const [x, y] = coordsOf(from)
  const within = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value))
  return pointAt(within(x + dx, view.x0, view.x1), within(y + dy, view.y0, view.y1))
}
