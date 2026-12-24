// Доска догоняет партию, которую ведёт сервер: новые ходы ложатся по одному, остальное появляется сразу.
import { wholeBoard } from '@tropa/board'
import { type Board, type Color, type Point, replay } from '@tropa/go'
import type { Stones, WireMove } from '@tropa/protocol'
import type { TableController } from './TableController.ts'

/** Партия целиком: так её присылает сервер. */
export interface PlayedGame {
  n: number
  handicap: number
  setup: Stones
  moves: readonly WireMove[]
}
export const boardOf = ({ n, setup, moves }: PlayedGame): Board =>
  replay(
    { size: n, black: setup.b, white: setup.w },
    moves.map(({ c, p }) => ({ color: c, point: p })),
  )

/** Столько ходов подряд ещё показываем по одному. */
const FEW = 4
interface Shown {
  /** Размер и фора: с другими это другая доска. */
  base: string
  moves: string[]
}

export class MoveFollower<Game extends PlayedGame> {
  private readonly table: TableController
  private readonly decorate: (game: Game) => void
  private queue = Promise.resolve()
  private shown: Shown | null = null
  private wanted: Game | null = null

  /** decorate: метки, земля и чаши поверх партии, когда все камни легли. */
  constructor(table: TableController, decorate: (game: Game) => void) {
    this.table = table
    this.decorate = decorate
  }

  /** Все камни, которые уже летят, легли. */
  settled(): Promise<void> {
    return this.queue
  }
  /** Сервер не согласился с тем, что на доске: в следующий раз расставим заново. */
  distrust(): void {
    this.shown = null
  }
  /** Свой камень ложится сразу, не дожидаясь сервера. */
  lay(point: Point, color: Color): void {
    this.shown?.moves.push(color + point)
    this.table.marks([])
    this.then(async () => void (await this.table.put(point, color)))
  }
  follow(game: Game): void {
    this.wanted = game
    this.then(async () => {
      if (this.wanted !== game) return
      await this.catchUp(game)
      if (this.wanted === game) this.decorate(game)
    })
  }

  private then(step: () => Promise<void>): void {
    this.queue = this.queue.then(step).catch((error) => {
      if (this.table.signal.aborted) return
      reportError(error)
      this.distrust()
    })
  }

  private async catchUp(game: Game): Promise<void> {
    const { table, shown } = this
    const moves = game.moves.map(({ c, p }) => c + (p ?? ''))
    const base = `${game.n}/${game.handicap}`
    const isNear =
      shown?.base === base &&
      shown.moves.length <= moves.length &&
      moves.length - shown.moves.length < FEW &&
      shown.moves.every((move, i) => move === moves[i])
    if (!isNear) {
      if (shown?.base !== base) table.setView(wholeBoard(game.n))
      table.show(boardOf(game), game.moves.at(-1)?.p)
      this.shown = { base, moves }
      return
    }
    for (const { c: color, p: point } of game.moves.slice(shown.moves.length)) {
      shown.moves.push(color + (point ?? ''))
      table.marks([])
      table.territory(null)
      if (!point) table.board.play({ color, point })
      else if ((await table.put(point, color)) < 0) table.show(boardOf(game), point)
    }
  }
}
