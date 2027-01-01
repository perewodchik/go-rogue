// Проигрыватель записи: какой ход на доске и как попасть на другой.
import { Board } from '@tropa/go'
import { wholeBoard } from '@tropa/board'
import { createStore } from 'zustand'
import { knock } from '../../model/index.ts'
import type { Replay } from '../../nav/index.ts'
import type { TableController } from '../../table/index.ts'

export class ReplayPlayer {
  readonly replay: Replay
  /** Сколько ходов на доске. */
  readonly state = createStore<{ at: number }>(() => ({ at: 0 }))
  private readonly table: TableController

  constructor(table: TableController, replay: Replay) {
    this.table = table
    this.replay = replay
    table.setView(wholeBoard(replay.setup.size))
    table.seats(replay.me || 'B')
    this.show(0)
  }
  get count(): number {
    return this.replay.moves.length
  }
  get at(): number {
    return this.state.getState().at
  }

  boardAt(count: number): Board {
    const board = Board.from(this.replay.setup)
    for (const move of this.replay.moves.slice(0, count)) board.force(move)
    return board
  }
  private show(at: number): void {
    this.state.setState({ at })
    this.table.show(this.boardAt(at), this.replay.moves[at - 1]?.point)
  }
  /** Вперёд и назад одинаково быстро: камень сразу на месте, только стучит. */
  go(to: number): void {
    const target = Math.max(0, Math.min(this.count, to))
    if (target === this.at) return
    if (target === this.at + 1 && this.replay.moves[this.at]!.point) knock()
    this.show(target)
  }
}
