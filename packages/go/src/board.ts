// Доска для экранов и сервера: пункты буквами, цвета 'B' и 'W', запрет хода с причиной.
import { BLACK, EMPTY, Grid, NOWHERE, WHITE, type Side } from './grid.ts'
import { coordsOf, pointAt } from './point.ts'
import type { Color, Move, Point, Position } from './types.ts'

/** Почему ход невозможен: пункт занят, это ко, у камня не будет дыханий. */
export type Refusal = 'taken' | 'ko' | 'suicide'
export type PlayResult = { ok: true; captured: Point[] } | { ok: false; why: Refusal }

export const sideOf = (color: Color): Side => (color === 'B' ? BLACK : WHITE)
export const colorOf = (cell: number | undefined): Color | null =>
  cell === BLACK ? 'B' : cell === WHITE ? 'W' : null

export class Board {
  readonly grid: Grid

  constructor(size: number, grid: Grid = new Grid(size)) {
    this.grid = grid
  }

  static from({ size, black, white }: Position): Board {
    const board = new Board(size)
    for (const point of black) board.grid.cells[board.indexOf(point)] = BLACK
    for (const point of white) board.grid.cells[board.indexOf(point)] = WHITE
    return board
  }

  get size(): number {
    return this.grid.size
  }
  /** Сколько ходов сделано, вместе с пасами. */
  get moves(): number {
    return this.grid.moves
  }
  /** Сколько пасов подряд. */
  get passes(): number {
    return this.grid.passes
  }
  /** Пункт, куда сейчас нельзя из-за ко. */
  get ko(): Point | null {
    return this.pointOf(this.grid.ko)
  }

  copy(): Board {
    return new Board(this.size, this.grid.copy())
  }

  at(point: Point): Color | null {
    return colorOf(this.grid.cells[this.indexOf(point)])
  }

  /** Сколько чужих камней снял этот цвет. */
  capturedBy(color: Color): number {
    return this.grid.captured[sideOf(color)]!
  }

  play({ color, point }: Move): PlayResult {
    if (point === null) {
      this.grid.pass()
      return { ok: true, captured: [] }
    }
    const why = this.refusal(color, point)
    if (why) return { ok: false, why }
    const before = this.grid.cells.slice()
    this.grid.play(this.indexOf(point), sideOf(color))
    return { ok: true, captured: this.goneSince(before) }
  }

  /** Ход из чужой записи: правила уже проверили там, поэтому камень встаёт в любом случае. */
  force(move: Move): void {
    this.grid.ko = NOWHERE
    if (this.play(move).ok || !move.point) return
    this.grid.cells[this.indexOf(move.point)] = sideOf(move.color)
    this.grid.moves++
  }

  /** Почему сюда нельзя. null: можно. */
  refusal(color: Color, point: Point): Refusal | null {
    const index = this.indexOf(point)
    if (this.grid.cells[index] !== EMPTY) return 'taken'
    if (index === this.grid.ko) return 'ko'
    return this.grid.copy().play(index, sideOf(color)) < 0 ? 'suicide' : null
  }

  /** Снимает камни без хода: мёртвые в конце партии. */
  remove(points: Iterable<Point>): void {
    for (const point of points) this.grid.cells[this.indexOf(point)] = EMPTY
  }

  group(point: Point): Point[] {
    return this.names(this.grid.group(this.indexOf(point)).stones)
  }

  liberties(point: Point): Point[] {
    return this.names(this.grid.group(this.indexOf(point)).liberties)
  }

  points(): Point[] {
    return this.names(this.grid.points())
  }

  stones(): { black: Point[]; white: Point[] } {
    const of = (side: Side) => this.names(this.grid.points().filter((at) => this.grid.cells[at] === side))
    return { black: of(BLACK), white: of(WHITE) }
  }

  indexOf(point: Point): number {
    return this.grid.index(...coordsOf(point))
  }

  pointOf(index: number): Point | null {
    return index === NOWHERE ? null : pointAt(...this.grid.coords(index))
  }

  names(indexes: Iterable<number>): Point[] {
    return Array.from(indexes, (index) => pointAt(...this.grid.coords(index)))
  }

  private goneSince(before: Int8Array): Point[] {
    const { cells } = this.grid
    return this.names(this.grid.points().filter((at) => before[at] !== EMPTY && cells[at] === EMPTY))
  }
}

/** Доска после любого числа ходов. Невозможные ходы пропускаются, как в старых записях. */
export function replay(setup: Position, moves: readonly Move[]): Board {
  const board = Board.from(setup)
  for (const move of moves) board.play(move)
  return board
}
