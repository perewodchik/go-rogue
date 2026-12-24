// Доска догоняет партию: новые ходы ложатся по одному, остальное появляется сразу.
import { wholeBoard } from '@tropa/board'
import type { Board } from '@tropa/go'
import { type Color, type Point, replay, type Score, score } from '@tropa/go'
import type { GameView } from '@tropa/protocol'
import type { TableController } from '../../../table/index.ts'

export const boardOf = ({ n, setup, moves }: GameView): Board =>
  replay(
    { size: n, black: setup.b, white: setup.w },
    moves.map(({ c, p }) => ({ color: c, point: p })),
  )
export const scoreOf = (game: GameView): Score => score(boardOf(game), game.dead, game.komi)
/** На доске и на дощечках счёт: договариваются о мёртвых или партия досчитана. */
export const isCounted = ({ phase, result }: GameView): boolean =>
  phase === 'score' || (phase === 'end' && result?.by === 'score')

/** Столько ходов подряд ещё показываем по одному. */
const FEW = 4
interface Shown {
  /** Размер и фора: с другими это другая доска. */
  base: string
  moves: string[]
}

export class BoardFollower {
  private readonly table: TableController
  private queue = Promise.resolve()
  private shown: Shown | null = null
  private wanted: GameView | null = null

  constructor(table: TableController) {
    this.table = table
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
  follow(game: GameView): void {
    this.wanted = game
    this.then(async () => {
      if (this.wanted !== game) return
      await this.catchUp(game)
      this.table.seats(game.you || 'B')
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

  private async catchUp(game: GameView): Promise<void> {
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

  private decorate(game: GameView): void {
    const { table } = this
    if (isCounted(game)) {
      const dead = new Set(game.dead)
      const { B, W } = scoreOf(game).territory
      const empty = (points: Point[]) => points.filter((point) => !dead.has(point))
      table.territory({ B: empty(B), W: empty(W) })
      table.marks(game.dead.map((point) => ({ point, kind: 'cross' })))
      return
    }
    const last = game.moves.at(-1)?.p
    table.territory(null)
    table.marks(last ? [{ point: last, kind: 'last' }] : [])
  }
}
