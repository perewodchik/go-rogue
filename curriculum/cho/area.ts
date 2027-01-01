// Где идёт бой: пункты, до которых от группы не дальше нескольких шагов, и камни, которые могут снять.
import { Board, type Color, otherColor, type Point, type Position } from '../../packages/go/src/index.ts'

export const near = (board: Board, point: Point): Point[] => {
  const single = new Board(board.size)
  single.play({ color: 'B', point })
  return single.liberties(point)
}

export interface Reach {
  /** Сколько пустых пунктов от группы ещё считаем боем. */
  reach: number
  /** Чужую цепочку, у которой дыханий не больше, могут снять: бой идёт и за ней. */
  weak: number
  /** Группа выбирается сама: ей нужны и дыхания соседних чужих цепочек, с них она грозит снять. */
  canStrike: boolean
}

/** Цепочка, которой хватит двух ходов снаружи: ход рядом с ней уже угроза. */
const SHORT = 2

export function battlefield(position: Position, target: Color, stones: readonly Point[], { reach, weak, canStrike }: Reach): Point[] {
  const board = Board.from(position)
  const far = new Map<Point, number>(stones.map((point) => [point, 0]))
  const queue = [...stones]
  const isWeak = (point: Point) => board.liberties(point).length <= weak && board.group(point).length <= 4
  for (const point of queue)
    for (const next of near(board, point)) {
      const cell = board.at(next)
      const step = far.get(point)! + (cell ? 0 : 1)
      if (far.has(next) || step > reach || (cell && cell !== target && !isWeak(next))) continue
      far.set(next, step)
      queue.push(next)
    }
  // Чужие камни, у которых все дыхания внутри: их могут снять, и бой пойдёт на их месте.
  const foe = otherColor(target)
  /** Дышит только там, где уже бой. */
  const isShut = (point: Point) => board.liberties(point).some((at) => far.has(at))
  const grow = (): boolean => {
    let grew = false
    const { black, white } = board.stones()
    for (const point of foe === 'B' ? black : white) {
      if (far.has(point)) continue
      const liberties = board.liberties(point)
      if (liberties.length > 4 || !liberties.every((at) => far.has(at))) continue
      const group = board.group(point)
      if (!group.some((at) => near(board, at).some((side) => far.has(side)))) continue
      for (const at of group) far.set(at, 0)
      grew = true
    }
    // Пункт, запертый между нашими: угол доски за двумя пустыми.
    for (const point of board.points()) {
      if (board.at(point) || far.has(point) || !near(board, point).every((side) => far.has(side) || board.at(side) === foe)) continue
      if (!near(board, point).some((side) => far.has(side) || isShut(side))) continue
      far.set(point, 0)
      grew = true
    }
    return grew
  }
  while (grow());
  if (canStrike) {
    const { black, white } = board.stones()
    for (const point of foe === 'B' ? black : white) {
      const liberties = board.liberties(point)
      const group = board.group(point)
      if (liberties.length > SHORT || !group.some((at) => near(board, at).some((side) => far.has(side)))) continue
      // Вместе с соседями: на самый край области группа ходить не может.
      for (const at of [...group, ...liberties, ...liberties.flatMap((own) => near(board, own))])
        if (group.includes(at) || !board.at(at)) far.set(at, 0)
    }
  }
  while (grow());
  return [...far.keys()].sort()
}
