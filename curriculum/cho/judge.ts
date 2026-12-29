// Чего стоит позиция для того, кто решает: чисто, ко или ничего. Считает solver.ts.
import type { Color, Point } from '../../packages/go/src/index.ts'
import { indexOf, nameOf, PASS, type Side, sideOf, Solver, type Spot, type Task } from './solver.ts'

export type Goal = 'kill' | 'live'
/**
 * 4 чисто; 3 изогнутая четвёрка в углу: по правилам группа мертва, хотя на доске это ко;
 * 2 ко, первую угрозу ищет соперник; 1 ко, первую угрозу ищет решающий; 0 не вышло.
 */
export type Worth = 0 | 1 | 2 | 3 | 4

/**
 * Одна и та же позиция для трёх расчётов: сколько угроз и у кого. ply: сколько полуходов сделано.
 * real: она же на настоящей доске, без допущений о том, что снаружи. null: там так сходить нельзя.
 */
export type Stand = readonly [clean: Spot, first: Spot, second: Spot, ply: number, real: Spot | null]

export interface Settings {
  goal: Goal
  task: Task
  /** Настоящая позиция, если в task добавлены камни. */
  real?: Pick<Task, 'black' | 'white'>
  /** Дальше стольких полуходов не считаем: кого не сняли, тот жив. */
  deepest: number
  /** Сколько угроз у соперника, когда проверяем, чисто ли. */
  threats?: number
}

export class Judge {
  readonly goal: Goal
  readonly me: Side
  readonly rival: Side
  readonly start: Stand
  readonly points: Point[]
  private readonly deepest: number
  private readonly theirs: Solver
  private readonly mine: Solver
  private readonly real: Solver

  constructor({ goal, task, real, deepest, threats = 1 }: Settings) {
    this.goal = goal
    this.deepest = deepest
    const me: Color = goal === 'kill' ? (task.target === 'B' ? 'W' : 'B') : task.target
    this.me = sideOf(me)
    this.rival = (3 - this.me) as Side
    this.theirs = new Solver(task, me === 'B' ? 'W' : 'B', threats)
    this.mine = new Solver(task, me, 0)
    this.real = new Solver({ ...task, ...real }, me, 0)
    const { start } = this.mine
    this.start = [this.theirs.start, start, { ...start, threats: 1 }, 0, this.real.start]
    this.points = [...task.area]
  }

  get nodes(): number {
    return this.theirs.nodes + this.mine.nodes
  }

  move(stand: Stand, point: Point | null, side: Side, byHand?: 'walled'): Stand | null {
    const at = point === null ? PASS : indexOf(point)
    const [clean, first, second, ply, real] = stand
    const next = [
      this.theirs.move(clean, at, side, byHand),
      this.mine.move(first, at, side, byHand),
      this.mine.move(second, at, side, byHand),
    ] as const
    // Отбить ко сразу может не каждый. На доске это запрещено всем.
    if (point !== null && at === clean.ko) return null
    return next[0] && next[1] && next[2]
      ? [next[0], next[1], next[2], ply + 1, real && this.real.move(real, at, side, 'open')]
      : null
  }

  /** За сколько полуходов снимут группу, если всё честно. */
  distance(stand: Stand, side: Side): number | null {
    return this.theirs.distance(stand[0], side, this.depthAt(stand))
  }

  /** С каждым ходом глубины меньше: иначе ответ стоил бы не столько, сколько ход до него. */
  private depthAt([, , , ply]: Stand): number {
    return Math.max(1, this.deepest + 1 - ply)
  }

  private holds(level: 0 | 1 | 2, stand: Stand, side: Side, deepest: number): boolean {
    const solver = level ? this.mine : this.theirs
    // Углубляемся по шагу: порядок ходов из мелкого перебора ускоряет глубокий.
    const isTaken = solver.distance(stand[level], side, deepest) !== null
    return isTaken === (this.goal === 'kill')
  }

  /**
   * upTo: выше проверять незачем, столько не выйдет. Изогнутую четвёрку ищем, только когда чисто не выходит ничем.
   */
  worth(stand: Stand, side: Side, upTo: Worth, deepest = this.depthAt(stand)): Worth {
    if (upTo === 4 && this.holds(0, stand, side, deepest)) return 4
    if (upTo >= 2 && this.holds(1, stand, side, deepest))
      return upTo === 3 && this.isPatient(stand, side, deepest) ? 3 : 2
    return upTo >= 1 && this.holds(2, stand, side, deepest) ? 1 : 0
  }

  /** Изогнутая четвёрка: спешить некуда, пропустил ход, а лучше сопернику не стало. */
  private isPatient(stand: Stand, side: Side, deepest: number): boolean {
    if (this.goal === 'live') return false
    if (side === this.me)
      return this.options(stand, side).some((point) => {
        const next = this.move(stand, point, side)!
        return this.holds(1, next, this.rival, deepest) && this.isPatient(next, this.rival, deepest)
      })
    return this.options(stand, side).every((point) =>
      this.holds(1, this.move(this.move(stand, point, side)!, null, this.me)!, side, deepest),
    )
  }

  /** Все ходы и пас последним. */
  options(stand: Stand, side: Side): (Point | null)[] {
    return [...this.points.filter((point) => this.move(stand, point, side)), null]
  }

  /** Ход мимо боя: спасать отсюда нечем. Когда убивают, таких ходов нет: за краем области всё и так наше. */
  isAway([{ cells }]: Stand, point: Point | null): boolean {
    return this.goal === 'live' && (point === null || this.mine.isEdge(cells, indexOf(point)))
  }

  /** Всё, что может сделать человек, и что из этого вышло. */
  tries(stand: Stand): { point: Point | null; next: Stand }[] {
    return [...this.points, null].flatMap((point) => {
      const next = this.move(stand, point, this.me, 'walled')
      return next ? [{ point, next }] : []
    })
  }

  /** Глаза живой группы. null: без ответов она ещё может погибнуть. */
  eyes([{ cells }]: Stand): Point[][] | null {
    return this.mine.eyes(cells)?.map((room) => room.map(nameOf).sort()) ?? null
  }

  isTaken([spot]: Stand): boolean {
    return this.mine.isTaken(spot)
  }
}
