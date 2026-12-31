// Рисунок позиции в задачу для перебора и ответ на неё: какие первые ходы верны и нужен ли ход вообще.
import { Board, coordsOf, type Point, pointAt } from '../../packages/go/src/index.ts'
import { BLACK, type Grid, type Side, WHITE } from '../../packages/go/src/grid.ts'
import { Solver } from './solver.ts'

/** catch: поймать T. join: связать A. save: спасти S. cut: не дать связаться C. */
export type Aim = 'catch' | 'join' | 'save' | 'cut'
export interface Shape {
  /**
   * Рисунок: X свои камни, O чужие, точка пусто. T чужие, которых ловят, S свои, которых спасают,
   * A свои, которых связывают, C чужие, которых разрезают, K свои, которых нельзя отдать.
   * Верхняя строка лежит на краю доски, последний столбец в углу.
   */
  rows: readonly string[]
  at: 'corner' | 'side' | 'center'
  /** Сколько ходов нападающего считать. */
  deep?: number
}
const SIZE = 19
const OWN = 'XSAK'
const LAST = SIZE - 1

export interface Placed {
  own: Point[]
  foe: Point[]
  marks: Record<string, Point[]>
  area: Point[]
}
export function placed({ rows, at }: Shape): Placed {
  const width = rows[0]!.length
  const left = at === 'corner' ? SIZE - width : (SIZE - width) >> 1
  const top = at === 'center' ? (SIZE - rows.length) >> 1 : 0
  const [own, foe, area]: [Point[], Point[], Point[]] = [[], [], []]
  const marks: Record<string, Point[]> = {}
  rows.forEach((row, y) => {
    if (row.length !== width) throw new Error(`Кривой рисунок: ${rows.join('/')}`)
    ;[...row].forEach((cell, x) => {
      const point = pointAt(left + x, top + y)
      area.push(point)
      if (cell === '.') return
      ;(OWN.includes(cell) ? own : foe).push(point)
      if (!'XO'.includes(cell)) (marks[cell] ??= []).push(point)
    })
  })
  return { own, foe, marks, area }
}

export class Judge {
  readonly aim: Aim
  readonly solver: Solver
  readonly start: Grid
  readonly board: Board
  readonly me: Side = BLACK
  readonly rival: Side = WHITE
  readonly deep: number
  readonly area: Point[]
  constructor(shape: Shape) {
    const { own, foe, marks, area } = placed(shape)
    this.board = Board.from({ size: SIZE, black: own, white: foe })
    for (const point of [...own, ...foe]) if (!this.board.liberties(point).length) throw new Error(`Камень без дыханий: ${point}`)
    this.start = this.board.grid
    this.area = area
    this.deep = shape.deep ?? 4
    this.aim = marks['T'] ? 'catch' : marks['A'] ? 'join' : marks['S'] ? 'save' : 'cut'
    const at = (name: string) => (marks[name] ?? []).map((point) => this.board.indexOf(point))
    const isAttack = this.aim === 'catch' || this.aim === 'join'
    this.solver = new Solver({
      grid: this.start,
      attacker: isAttack ? this.me : this.rival,
      learner: this.me,
      catches: isAttack ? at('T') : at('S'),
      join: isAttack ? at('A') : at('C'),
      keep: at('K'),
      area: area.map((point) => this.board.indexOf(point)),
    })
  }
  get isAttack(): boolean {
    return this.solver.task.attacker === this.me
  }
  /** Вышло ли у ученика, если сейчас ходит side. */
  isGood(grid: Grid, side: Side, left = this.deep): boolean {
    return this.isAttack ? this.solver.wins(grid, side, left) : !this.solver.wins(grid, side, left)
  }
  options(grid: Grid, side: Side): { at: number; next: Grid }[] {
    return this.solver.sorted(grid).flatMap((at) => {
      const next = this.solver.move(grid, at, side)
      return next ? [{ at, next }] : []
    })
  }
  firsts(grid = this.start, left = this.deep): number[] {
    const after = this.isAttack ? left - 1 : left
    return this.options(grid, this.me).flatMap(({ at, next }) => (this.isGood(next, this.rival, after) ? [at] : []))
  }
  /** Ход нужен: пропустят его, и не выйдет. */
  isUrgent(): boolean {
    return !this.isGood(this.start, this.rival, this.deep)
  }
  name(at: number): Point {
    return this.board.pointOf(at)!
  }
}
/** Пункт на рисунке: строка и столбец с единицы, чтобы сверять глазами. */
export const spot = ({ rows, at }: Shape, point: Point): string => {
  const width = rows[0]!.length
  const [x, y] = coordsOf(point)
  const left = at === 'corner' ? SIZE - width : (SIZE - width) >> 1
  const top = at === 'center' ? (SIZE - rows.length) >> 1 : 0
  return `${y - top + 1}.${x - left + 1}`
}
export { LAST }
