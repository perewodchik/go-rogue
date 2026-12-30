// Что с группой: жива, мертва, решает очередь или ко. Считает точный перебор сборника «Жизнь и смерть».
import { Board, coordsOf, type Color, type Point, pointAt } from '../../packages/go/src/index.ts'
import { battlefield } from '../cho/area.ts'
import { type Goal, Judge, type Worth } from '../cho/judge.ts'

/** turn: решает очередь хода. ko: одна из сторон добивается ко. */
export type Status = 'alive' | 'dead' | 'turn' | 'ko'
export interface Shape {
  /**
   * Рисунок: X группа, о которой спрашивают, O соперник, ! его камень, который можно снять, точка пусто.
   * Верхняя строка лежит на краю доски, последний столбец в углу.
   */
  rows: readonly string[]
  /** corner: угол справа сверху. side: край сверху. center: посередине, соперник обступает группу сам. */
  at: 'corner' | 'side' | 'center'
  /** Насколько далеко от группы ещё идёт бой. */
  reach?: number
  deep?: number
  /**
   * Поле боя пунктами через пробел, когда обычное не подходит. На его внешний край группа ходить не может:
   * пункты, где она отбивается, должны лежать внутри.
   */
  field?: string
}
export interface Placed {
  own: Point[]
  foe: Point[]
}

/** Снять группу с большим мёртвым глазом долго. На 25 полуходах мёртвая дверь ещё казалась живой. */
const DEEP = 37
const SIZE = 19
export function placed({ rows, at }: Shape): Placed {
  const width = rows[0]!.length
  const [left, top] = at === 'corner' ? [SIZE - width, 0] : at === 'side' ? [Math.floor((SIZE - width) / 2), 0] : [Math.floor((SIZE - width) / 2), Math.floor((SIZE - rows.length) / 2)]
  const own: Point[] = []
  const foe: Point[] = []
  rows.forEach((row, y) => {
    if (row.length !== width) throw new Error(`Кривой рисунок: ${rows.join('/')}`)
    ;[...row].forEach((cell, x) => {
      if (cell === 'X') own.push(pointAt(left + x, top + y))
      else if (cell !== '.') foe.push(pointAt(left + x, top + y))
    })
  })
  if (at !== 'center') return { own, foe }
  // Всё, чего группа касается снаружи рисунка, занято соперником.
  const ring = new Set<Point>()
  for (const point of own) {
    const [x, y] = coordsOf(point)
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const [i, j] = [x + dx - left, y + dy - top]
      if (i < 0 || j < 0 || i >= width || j >= rows.length) ring.add(pointAt(x + dx, y + dy))
    }
  }
  return { own, foe: [...foe, ...ring] }
}

/** Группа чёрная: решатель сам меняет цвета, когда нападают белые. */
export function judgeOf(shape: Shape, goal: Goal, threats = 3): Judge {
  const { own, foe } = placed(shape)
  const colors = goal === 'kill' ? { black: foe, white: own } : { black: own, white: foe }
  const target: Color = goal === 'kill' ? 'W' : 'B'
  const area = shape.field ? (shape.field.split(' ') as Point[]) : battlefield({ size: SIZE, ...colors }, target, own, { reach: shape.reach ?? 3, weak: 1, canStrike: false })
  Board.from({ size: SIZE, ...colors })
  return new Judge({ goal, task: { ...colors, target, stones: own, area }, deepest: shape.deep ?? DEEP, threats })
}

export interface Verdict {
  status: Status
  /** Чего добьётся соперник, если пойдёт первым, и чего группа. 4 чисто, 3 изогнутая четвёрка в углу, 1–2 ко, 0 ничего. */
  kill: Worth
  live: Worth
}
export function verdictOf(shape: Shape): Verdict {
  const worth = (goal: Goal) => {
    const judge = judgeOf(shape, goal)
    return judge.worth(judge.start, judge.me, 4)
  }
  const kill = worth('kill')
  if (!kill) return { status: 'alive', kill, live: 4 }
  const live = worth('live')
  return { status: !live ? 'dead' : live === 4 && kill >= 3 ? 'turn' : 'ko', kill, live }
}
