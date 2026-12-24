// Проигрыватель ходов: доска показывает рисунок книги ход за ходом.
import type { BoardView } from '@tropa/board'
import { crop } from '@tropa/board'
import type { Diagram } from '@tropa/content'
import type { Color, Point } from '@tropa/go'
import { create } from 'zustand'
import { getSaved, setBookmark } from '../../../model/index.ts'
import { getPlace } from '../../../nav/index.ts'
import { type Frame, framesOf, marksAt } from './frames.ts'

export interface PlayerState {
  at: number
  count: number
  isPass: boolean
  isRunning: boolean
  withNumbers: boolean
}
const sleep = (ms: number) => new Promise((done) => setTimeout(done, ms))

export class MovePlayer {
  readonly use = create<PlayerState>(() => ({
    at: 0,
    count: 0,
    isPass: false,
    isRunning: false,
    withNumbers: getSaved().book?.num !== false,
  }))
  diagram: Diagram | null = null
  private frames: Frame[] = []
  private view: BoardView | null = null
  /** Растёт с каждым шагом: старое движение узнаёт, что его обогнали. */
  private turn = 0
  /** Камни на доске ещё летят. */
  private isMoving = false
  private run = {}

  constructor(diagram?: Diagram) {
    if (diagram) this.show(diagram)
  }

  get at(): number {
    return this.use.getState().at
  }
  get count(): number {
    return this.use.getState().count
  }
  get isRunning(): boolean {
    return this.use.getState().isRunning
  }
  canStep = (by: 1 | -1): boolean => (by > 0 ? this.at < this.count : this.at > 0)

  /** Доска появилась на странице или ушла с неё. */
  attach = (view: BoardView | null): void => {
    this.view = view
    if (!view) this.turn++
    if (view && this.diagram) {
      view.setView(crop(this.diagram))
      this.lay()
    }
  }
  show(diagram: Diagram, at: number | 'end' = 0): void {
    if (diagram !== this.diagram) {
      this.diagram = diagram
      this.frames = framesOf(diagram)
      this.use.setState({ count: diagram.moves.length })
      this.view?.setView(crop(diagram))
    }
    this.jump(at === 'end' ? this.count : at)
  }
  jump(to: number): void {
    this.stop()
    this.turn++
    this.setAt(Math.max(0, Math.min(this.count, to)))
    this.lay()
  }
  async forward(): Promise<void> {
    this.stop()
    await this.advance()
  }
  async back(): Promise<void> {
    this.stop()
    if (!this.canStep(-1)) return
    const turn = ++this.turn
    const { move } = this.frames[this.at]!
    this.setAt(this.at - 1)
    if (!move?.point) return this.lay()
    // Снятые этим ходом камни уже стоят, а сам он уходит с доски.
    this.isMoving = true
    this.setStones(new Map([...this.frames[this.at]!.stones, [move.point, move.color]]))
    this.view?.marks([])
    await this.view?.remove([move.point])
    if (turn === this.turn) this.lay()
  }
  /** Показать ходы сами по себе. С последнего хода показ начинается сначала. */
  async play(wait = 0): Promise<void> {
    if (!this.count) return
    if (this.at >= this.count) this.jump(0)
    const run = (this.run = {})
    const goesOn = () => this.run === run && this.isRunning
    this.use.setState({ isRunning: true })
    const pause = this.count > 16 ? 140 : this.count > 8 ? 260 : 480
    await sleep(wait || (this.at ? 0 : 260))
    while (goesOn() && this.at < this.count && !getPlace().activity) {
      await this.advance()
      if (!goesOn()) return
      await sleep(pause)
    }
    if (goesOn()) this.stop()
  }
  stop(): void {
    if (this.isRunning) this.use.setState({ isRunning: false })
  }
  toggle = (): void => (this.isRunning ? this.stop() : void this.play())
  toggleNumbers = (): void => {
    const withNumbers = !this.use.getState().withNumbers
    this.use.setState({ withNumbers })
    setBookmark({ num: withNumbers })
    this.mark()
  }

  private async advance(): Promise<void> {
    if (!this.canStep(1)) return
    if (this.isMoving) this.lay()
    const turn = ++this.turn
    this.setAt(this.at + 1)
    const { move, gone } = this.frames[this.at]!
    if (!move?.point) return this.mark()
    this.isMoving = true
    await this.view?.place(move.point, move.color, { last: false })
    if (turn !== this.turn) return
    this.mark()
    if (gone.length) await this.view?.remove(gone)
    if (turn === this.turn) this.isMoving = false
  }
  private setAt(at: number): void {
    this.use.setState({ at, isPass: at > 0 && !this.frames[at]!.move?.point })
  }
  private lay(): void {
    this.setStones(this.frames[this.at]!.stones)
    this.mark()
    this.isMoving = false
  }
  private mark(): void {
    if (!this.diagram) return
    this.view?.marks(marksAt(this.diagram, this.frames, this.at, this.use.getState().withNumbers))
  }
  private setStones(stones: ReadonlyMap<Point, Color>): void {
    const of = (color: Color) => [...stones].filter(([, own]) => own === color).map(([point]) => point)
    this.view?.setStones(of('B'), of('W'))
  }
}
