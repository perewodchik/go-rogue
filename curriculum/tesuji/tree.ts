// Дерево ответов для «Приёмов» в том же виде, что у задач Чо Чикуна: приложение играет по нему за соперника.
//
// Верный ход: цель всё ещё достижима. На него соперник отвечает там, где ученику труднее всего продолжить.
// Можно пропустить ход, и цель не уйдёт: решено. На ошибку соперник отвечает ходом, после которого цели уже не достичь.
import type { Point } from '../../packages/go/src/index.ts'
import type { Grid, Side } from '../../packages/go/src/grid.ts'
import type { Answer } from '../cho/tree.ts'
import { other, Solver, type Task } from './solver.ts'

export type Turns = Record<string, Answer>[]
export interface Goal {
  task: Task
  /** Сколько ходов нападающего хватает. */
  deep: number
  name(at: number): Point
}
/** Сколько своих ходов ученик делает, самое большее. */
const LONG = 5

export function growTree({ task, deep, name }: Goal): { turns: Turns; line: Point[] } {
  const solver = new Solver(task)
  const me = task.learner
  const foe = other(me)
  const isAttack = task.attacker === me
  const holds = (grid: Grid, side: Side, left: number) => solver.wins(grid, side, left) === isAttack
  const options = (grid: Grid, side: Side) =>
    solver.sorted(grid).flatMap((at) => {
      const next = solver.move(grid, at, side)
      return next ? [{ at, next }] : []
    })
  const goods = (grid: Grid, left: number) =>
    options(grid, me).filter(({ next }) => holds(next, foe, isAttack ? left - 1 : left))
  /**
   * Ответ, после которого ученику ещё надо найти ход: самый долгий, при равных у спорных камней,
   * как ответил бы человек, при равных тот, где верных ходов меньше.
   */
  function resist(grid: Grid, left: number) {
    if (isAttack && solver.isWon(grid)) return null
    const spots = [...task.catches, ...task.join].filter((at) => grid.cells[at])
    const near = new Set(spots.flatMap((at) => [...grid.group(at).liberties]))
    let best: { at: number; next: Grid; score: number } | null = null
    for (const { at, next } of options(grid, foe)) {
      if (solver.isWon(next) || holds(next, foe, left)) continue
      const ways = goods(next, left).length
      if (!ways) continue
      const long = isAttack ? [1, 2, 3, 4, 5].findIndex((count) => count >= left || holds(next, me, count)) : 0
      const score = long * 1000 + (near.has(at) ? 100 : 0) - ways
      if (!best || score > best.score) best = { at, next, score }
    }
    return best
  }
  const turns: Turns = []
  const line: Point[] = []
  function turnOf(grid: Grid, left: number, long: number, isMain: boolean): number {
    const place = turns.length
    const moves: Record<string, Answer> = {}
    turns.push(moves)
    const right = goods(grid, left)
    if (!right.length) throw new Error('верного хода нет')
    for (const { at, next } of options(grid, me)) {
      const after = isAttack ? left - 1 : left
      const isFirst = at === right[0]!.at
      if (!right.some((own) => own.at === at)) {
        const reply = options(next, foe).find((own) => !holds(own.next, me, after))
        // Соперник может просто пройти мимо: цели уже не достичь.
        moves[name(at)] = { ...(reply && { reply: name(reply.at) }), end: 'lost' }
        continue
      }
      if (isMain && isFirst) line.push(name(at))
      const reply = long > 1 ? resist(next, after) : null
      if (!reply) {
        moves[name(at)] = { good: 1, end: 'done' }
        continue
      }
      if (isMain && isFirst) line.push(name(reply.at))
      const on = turnOf(reply.next, after, long - 1, isMain && isFirst)
      moves[name(at)] = { good: 1, reply: name(reply.at), next: on }
    }
    // Ход далеко от боя то же, что пропуск.
    const passed = solver.move(grid, null, me)!
    const reply = options(passed, foe).find((own) => !holds(own.next, me, left))
    moves['else'] = { ...(reply && { reply: name(reply.at) }), end: 'lost' }
    return place
  }
  turnOf(task.grid, deep, LONG, true)
  return { turns: turns.map(pack), line }
}

/** Одинаковые ответы на разные ходы пишем один раз. */
function pack(moves: Record<string, Answer>): Record<string, Answer> {
  const same = new Map<string, string[]>()
  for (const [move, answer] of Object.entries(moves)) {
    const text = JSON.stringify(answer)
    same.set(text, [...(same.get(text) ?? []), move])
  }
  return Object.fromEntries([...same].map(([text, points]) => [points.join(' '), JSON.parse(text) as Answer]))
}
