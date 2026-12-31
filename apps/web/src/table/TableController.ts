// Доска на столе. Помнит позицию сама, а сцена её только показывает:
// окно с доской можно заменить посреди партии, и ничего не потеряется.
import { crop, type Mark, type Scene, type Territory, type View, wholeBoard } from '@tropa/board'
import type { Diagram } from '@tropa/content'
import { partSums } from './counted-land.ts'
import { note } from '../platform/index.ts'
import { Board, type Color, coordsOf, enclosedLand, otherColor, type Point, pointAt, score } from '@tropa/go'

interface Waiting {
  color: Color | null
  resolve(point: Point): void
}

/** Метки поверх партии. Территория, если она есть, заменяет показанную. */
export interface Overlay {
  marks: readonly Mark[]
  land: Territory | null
}

export const marksOf = ({ labels, marks }: Pick<Diagram, 'labels' | 'marks'>): Mark[] => [
  ...Object.entries(labels).map(([point, text]): Mark => ({ point, kind: 'text', text })),
  ...marks.map((point): Mark => ({ point, kind: 'dot' })),
]

/** Земля обеих сторон. Названы куски: доска поделена вся, и большое поле тоже чьё-то. */
const landOf = (board: Board, parts?: Diagram['parts']): Territory =>
  parts ? { ...score(board, [], 0).territory, sums: partSums(board, parts) } : enclosedLand(board)

export class TableController {
  board = new Board(9)
  /** За стол больше никого не ждут: всё, что ещё идёт, прерывается. Шаг урока ставит сюда свой. */
  signal: AbortSignal
  /** Сцене пора взять фокус, если он ни на чём. */
  onAsk?: () => void
  /** Можно ли нажать на пункт под указателем. Меняется и тогда, когда мышь стоит. */
  onAim?: (can: boolean) => void
  private scene: Scene | null = null
  private swapped = () => {}
  private stones = new Map<Point, Color>()
  private shownMarks: readonly Mark[] = []
  private land: Territory | null = null
  private showsLand = true
  /** Что поверх всего рисует панель разработчика. */
  private over: Overlay | null = null
  private view: View = wholeBoard(9)
  private last: Point | null = null
  /** Последний ход, который сцена не обводит сама: она появилась позже. */
  private ring: Point | null = null
  private seated: Color | null = null
  private waiting: Waiting | null = null
  private cursor: Point | null = null
  /** Прицел поставлен и ждёт подтверждения: указатель его не сдвигает. */
  private isPinned = false
  private pointer: Point | null = null

  constructor(signal: AbortSignal) {
    this.signal = signal
  }

  // Сцена

  attach(scene: Scene): () => void {
    this.scene = scene
    scene.setView(this.view)
    this.sync()
    this.showBowls()
    return () => {
      this.scene = null
      this.swapped()
    }
  }
  /** Ждёт, пока камень ляжет. Сцену заменили: ждать больше некого. */
  private async settle(motion?: Promise<void>): Promise<void> {
    const { signal } = this
    await Promise.race([motion, new Promise<void>((done) => (this.swapped = done))])
    signal.throwIfAborted()
  }
  private sync(): void {
    const of = (color: Color) => [...this.stones].filter(([, own]) => own === color).map(([point]) => point)
    this.scene?.setStones(of('B'), of('W'))
    this.ring = this.last && this.stones.has(this.last) ? this.last : null
    this.paint()
    this.paintLand()
  }
  private paintLand(): void {
    this.scene?.territory(this.over?.land ?? (this.showsLand ? this.land : null))
  }
  private paint(): void {
    const { ring, over } = this
    const shownMarks = over ? [...this.shownMarks, ...over.marks] : this.shownMarks
    const covered = !ring || shownMarks.some((mark) => mark.point === ring)
    this.scene?.marks(covered ? shownMarks : [...shownMarks, { point: ring, kind: 'last' }])
  }
  private showBowls(): void {
    const { board, seated: me } = this
    if (!me) return
    const captured = { B: board.capturedBy('B'), W: board.capturedBy('W') }
    this.scene?.bowls({ me, foe: otherColor(me), captured })
  }

  // Позиция

  setView(view: View): void {
    this.view = view
    this.scene?.setView(view)
  }
  /** Показывает диаграмму урока. */
  lay(diagram: Diagram): void {
    this.setView(diagram.part || diagram.window ? crop(diagram) : wholeBoard(diagram.size))
    this.show(Board.from(diagram))
    if (diagram.territory) this.territory(landOf(this.board, diagram.parts))
    this.marks(marksOf(diagram))
  }
  show(board: Board, last: Point | null = null): void {
    const { black, white } = board.stones()
    this.board = board
    this.last = last
    this.stones = new Map([
      ...black.map((point) => [point, 'B'] as const),
      ...white.map((point) => [point, 'W'] as const),
    ])
    this.land = null
    this.shownMarks = []
    this.sync()
    this.showBowls()
  }
  marks(marks: readonly Mark[]): void {
    this.shownMarks = marks
    this.paint()
  }
  territory(land: Territory | null): void {
    this.land = land
    this.paintLand()
  }
  /** Закрашивать ли территорию: это выбирают в «Виде». */
  setLandShown(shown: boolean): void {
    this.showsLand = shown
    this.paintLand()
  }
  overlay(over: Overlay | null): void {
    this.over = over
    this.paint()
    this.paintLand()
  }
  at(point: Point): Color | undefined {
    return this.stones.get(point)
  }
  /** Ход по правилам (или пас '--'). Отвечает, сколько камней снято, или −1, если сюда нельзя. */
  async put(point: Point, color: Color): Promise<number> {
    if (point === '--') {
      const passed = this.board.play({ color, point: null })
      return passed.ok ? 0 : -1
    }
    const played = this.board.play({ color, point })
    if (!played.ok) return -1
    const { captured } = played
    this.stones.set(point, color)
    this.last = point
    this.ring = null
    await this.settle(this.scene?.place(point, color))
    if (captured.length) {
      for (const gone of captured) this.stones.delete(gone)
      await this.settle(this.scene?.remove(captured))
      this.showBowls()
    }
    return captured.length
  }
  /** Убирает камни без хода. */
  async lift(points: readonly Point[]): Promise<void> {
    for (const point of points) this.stones.delete(point)
    this.board.remove(points)
    await this.settle(this.scene?.remove(points))
  }
  /** Чаши игроков у доски, если сцена их умеет. */
  seats(me: Color): void {
    this.seated = me
    this.showBowls()
  }

  /** Какая часть доски видна и что на ней отмечено. */
  get picture(): { view: View; marks: readonly Mark[] } {
    return { view: this.view, marks: this.shownMarks }
  }

  /** Что стоит на доске, словами. */
  report() {
    const { black, white } = this.board.stones()
    return {
      board: this.board.size,
      black: black.join(' '),
      white: white.join(' '),
      last: this.last ?? undefined,
      turn: this.waiting?.color ?? undefined,
    }
  }
  /** Пункт под точкой окна. */
  pick(x: number, y: number): Point | null {
    return this.scene?.pick(x, y) ?? null
  }

  // Ход человека

  /** Ждёт, какой пункт выберут. color: чей камень показывать под указателем, null: никакой. */
  askMove(color: Color | null, signal?: AbortSignal): Promise<Point> {
    const stop = signal ? AbortSignal.any([this.signal, signal]) : this.signal
    return new Promise((resolve, reject) => {
      const give = () => {
        if (this.waiting === asked) this.waiting = null
        if (this.isPinned) this.cursor = null
        this.isPinned = false
        this.aim()
        this.scene?.ghost(null)
        reject(stop.reason as Error)
      }
      const asked: Waiting = {
        color,
        resolve: (point) => {
          stop.removeEventListener('abort', give)
          resolve(point)
        },
      }
      if (stop.aborted) return give()
      stop.addEventListener('abort', give, { once: true })
      this.waiting = asked
      this.aim()
      this.onAsk?.()
    })
  }
  choose(point: Point | null): void {
    const { waiting } = this
    if (!point || !waiting) return
    this.waiting = null
    this.cursor = null
    this.isPinned = false
    this.aim()
    this.scene?.ghost(null)
    note('stone', { point, color: waiting.color })
    waiting.resolve(point)
  }
  /** Ждут ход: можно туда, куда пускают правила. Ждут выбора: можно на камень. */
  private aim(): void {
    const { waiting, pointer, board } = this
    const color = waiting?.color
    const can = !!waiting && !!pointer && (color ? !board.refusal(color, pointer) : this.stones.has(pointer))
    this.onAim?.(can)
  }
  hover(point: Point | null): void {
    this.pointer = point
    this.aim()
    if (this.isPinned) return
    const color = this.waiting?.color
    if (point === null) this.scene?.ghost(null)
    else if (color) this.scene?.ghost(this.stones.has(point) ? null : point, color)
  }
  /** Полупрозрачный камень: ход отправлен, но ещё не принят. null убирает его. */
  preview(point: Point | null, color?: Color): void {
    this.scene?.ghost(point, color)
  }
  /** Метка под стрелками. Возвращает пункт, чтобы его назвал диктор. */
  moveCursor(dx: number, dy: number): Point {
    const { x0, y0, x1, y1 } = this.view
    const [x, y] = this.cursor ? coordsOf(this.cursor) : [(x0 + x1) >> 1, (y0 + y1) >> 1]
    const within = (value: number, from: number, to: number) => Math.min(to, Math.max(from, value))
    this.cursor = pointAt(within(x + dx, x0, x1), within(y + dy, y0, y1))
    this.scene?.ghost(this.cursor, this.waiting?.color ?? 'B')
    return this.cursor
  }
  /** Ставит прицел и ждёт подтверждения. На занятом пункте метка видна, но ход туда не примут. */
  aimAt(point: Point | null): Point | null {
    if (!this.waiting) return null
    this.cursor = point
    this.isPinned = !!point
    this.scene?.ghost(point, this.waiting.color ?? 'B')
    return point
  }
  get aimed(): Point | null {
    return this.cursor
  }
  chooseCursor(): boolean {
    const { cursor } = this
    this.choose(cursor)
    return !!cursor
  }
}
