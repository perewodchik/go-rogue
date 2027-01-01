// Задача решена, а доска живая: можно играть дальше за обе стороны, отмотать и попробовать иначе.
import type { Diagram } from '@tropa/content'
import { type Move, otherColor, replay } from '@tropa/go'
import { create } from 'zustand'
import type { Desk } from '../../table/index.ts'

interface Trail {
  moves: readonly Move[]
  /** Сколько из них на доске. */
  at: number
}

export class PlayOn {
  readonly use
  private readonly desk: Desk
  private readonly start: Diagram
  private readonly solution: readonly Move[]
  private readonly over = new AbortController()
  /** Отмотали: ход теперь за другим. */
  private turn = new AbortController()
  /** Камень летит: отматываем, когда ляжет. */
  private isMoving = false
  private wanted: number | null = null
  private readonly done: Promise<void>

  /** solution: ходы решения, они уже на доске. */
  constructor(desk: Desk, start: Diagram, solution: readonly Move[]) {
    this.desk = desk
    this.start = start
    this.solution = solution
    this.use = create<Trail>(() => ({ moves: solution, at: solution.length }))
    this.done = this.run()
  }

  readonly goTo = (to: number): void => {
    const { moves } = this.use.getState()
    if (this.over.signal.aborted || to < 0 || to > moves.length) return
    if (this.isMoving) {
      this.wanted = to
      return
    }
    this.use.setState({ at: to })
    this.stand()
    this.turn.abort()
  }
  readonly turnBy = (by: 1 | -1): void => this.goTo(this.use.getState().at + by)
  /** Доску отдали: летящий камень уже лёг. */
  async stop(): Promise<void> {
    this.over.abort()
    await this.done
  }

  private stand(): void {
    const { table } = this.desk
    const { moves, at } = this.use.getState()
    const last = moves[at - 1]?.point
    table.show(replay(this.start, moves.slice(0, at)), last)
    if (last && moves === this.solution && at === moves.length) table.marks([{ point: last, kind: 'good' }])
  }
  private async run(): Promise<void> {
    const { table, signal } = this.desk
    const leave = AbortSignal.any([this.over.signal, signal])
    while (!leave.aborted) {
      this.turn = new AbortController()
      const { moves, at } = this.use.getState()
      const before = moves[at - 1]
      const color = before ? otherColor(before.color) : moves[0]!.color
      const point = await table.askMove(color, AbortSignal.any([leave, this.turn.signal])).catch(() => null)
      // Прервали не мы, а стол: его уже убрали.
      if (!point && !this.turn.signal.aborted) return
      if (!point) continue
      if (table.board.refusal(color, point)) {
        this.desk.nope()
        continue
      }
      this.use.setState({ moves: [...moves.slice(0, at), { color, point }], at: at + 1 })
      this.isMoving = true
      table.marks([])
      // Встали из-за стола: камень уже никому не нужен.
      await table.put(point, color).catch(() => {})
      this.isMoving = false
      const { wanted } = this
      this.wanted = null
      if (wanted !== null) this.goTo(wanted)
    }
  }
}
