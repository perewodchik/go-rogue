// Доска на холсте. На ней стоят все сцены, уроки, книга и предпросмотр.
import type { Color, Point } from '@tropa/go'
import { type BoardLook, findBoard } from '../looks/boards.ts'
import { findStones, type StoneLook } from '../looks/stones.ts'
import { woodTexture } from '../matter/wood.ts'
import { type View, wholeBoard } from './crop.ts'
import { type Frame, frameFor, pointUnder, spotOf, type Spot } from './frame.ts'
import type { Territory } from './land.ts'
import type { Mark } from './marks.ts'
import { entering, leaving, lengthOf, type Motion, type Running } from './motion.ts'
import { drawPlank } from './plank.ts'
import { drawTop } from './top.ts'

/** То, что игрок выбирает в настройках. */
export interface BoardSettings {
  board?: string
  stones?: string
  coords?: boolean
}
export interface BoardOptions extends BoardSettings {
  flat?: boolean
  /** Холст шире доски, чтобы тень и летящие камни не обрезались. */
  pad?: number
  /** Человек просил меньше движения. */
  calm?(): boolean
  /** Камень коснулся доски: пора стукнуть. */
  onKnock?(): void
}
export interface PlaceOptions {
  /** Отметить как последний ход. */
  last?: boolean
  from?: { x: number; y: number }
}

export class BoardView {
  readonly host: HTMLElement
  private readonly options: BoardOptions
  private readonly pad: number
  private readonly base = document.createElement('canvas')
  private readonly top = document.createElement('canvas')
  private readonly observer: ResizeObserver
  private view: View = wholeBoard(9)
  private stones = new Map<Point, Color>()
  private marked: Mark[] = []
  private land: Territory | null = null
  private hint: { point: Point; color: Color } | null = null
  private last: Point | null = null
  private running: Running[] = []
  private wood: HTMLCanvasElement | null = null
  private size = { width: 0, height: 0 }
  private density = 1
  private tick = 0
  private late: ReturnType<typeof setTimeout> | undefined
  /** Нет, пока у места нет размера. */
  frame: Frame | null = null

  /** Доска встаёт в host и берёт размер у него. */
  constructor(host: HTMLElement, options: BoardOptions = {}) {
    this.host = host
    this.options = { ...options }
    this.pad = options.pad ?? 48
    host.append(this.base, this.top)
    this.observer = new ResizeObserver(() => {
      const { width, height } = this.size
      if (host.clientWidth !== width || host.clientHeight !== height) this.resize(true)
    })
    this.observer.observe(host)
    this.resize()
  }
  destroy(): void {
    this.observer.disconnect()
    cancelAnimationFrame(this.tick)
    clearTimeout(this.late)
    this.base.remove()
    this.top.remove()
  }

  get boardLook(): BoardLook {
    return findBoard(this.options.board)
  }
  get stoneLook(): StoneLook {
    return findStones(this.options.stones)
  }
  colorAt = (point: Point): Color | undefined => this.stones.get(point)

  /** Игрок сменил доску, камни или координаты. */
  setLook(look: BoardSettings): void {
    const { board, coords } = this.options
    Object.assign(this.options, look)
    if (coords !== this.options.coords) this.resize()
    else if (board !== this.options.board) this.paint()
    else this.draw()
  }
  setView(view: View): void {
    this.view = { ...view }
    this.resize()
  }

  /** Пока окно тянут, дерево не пересчитываем: растягиваем старое. */
  resize(live = false): void {
    const { clientWidth: width, clientHeight: height } = this.host
    this.size = { width, height }
    if (!width || !height) return
    this.density = Math.min(2, window.devicePixelRatio || 1)
    const { coords = false, flat = false } = this.options
    this.frame = frameFor(width, height, this.view, { coords, flat })
    const outer = { width: width + this.pad * 2, height: height + this.pad * 2 }
    for (const canvas of [this.base, this.top]) {
      canvas.width = Math.round(outer.width * this.density)
      canvas.height = Math.round(outer.height * this.density)
      Object.assign(canvas.style, {
        position: 'absolute',
        pointerEvents: 'none',
        left: `${-this.pad}px`,
        top: `${-this.pad}px`,
        width: `${outer.width}px`,
        height: `${outer.height}px`,
      })
    }
    clearTimeout(this.late)
    const stretch = live && !!this.wood
    if (stretch) this.late = setTimeout(() => this.paint(), 160)
    this.paint(stretch)
  }

  spotOf(point: Point): Spot {
    return this.frame ? spotOf(this.frame, point) : { x: 0, y: 0, r: 0 }
  }
  /** Координаты окна в пункт. */
  pick(x: number, y: number): Point | null {
    if (!this.frame) return null
    const box = this.host.getBoundingClientRect()
    const scale = box.width / this.host.clientWidth || 1
    return pointUnder(this.frame, (x - box.left) / scale, (y - box.top) / scale)
  }

  setStones(black: readonly Point[], white: readonly Point[]): void {
    this.running.forEach((run) => run.finish())
    this.running = []
    this.stones = new Map([
      ...black.map((point) => [point, 'B'] as const),
      ...white.map((point) => [point, 'W'] as const),
    ])
    this.last = null
    this.draw()
  }
  place(point: Point, color: Color, { last = true, from }: PlaceOptions = {}): Promise<void> {
    this.hint = null
    if (last) this.last = point
    this.stones.set(point, color)
    const motion = entering(point, from)
    const knock = () => this.options.onKnock?.()
    if (this.options.calm?.()) knock()
    else setTimeout(knock, motion.ms * 0.86)
    return this.play(motion)
  }
  remove(points: readonly Point[], to?: { x: number; y: number }): Promise<void> {
    const gone = points.flatMap((point): [Point, Color][] => {
      const color = this.stones.get(point)
      return color ? [[point, color]] : []
    })
    points.forEach((point) => this.stones.delete(point))
    if (this.last && points.includes(this.last)) this.last = null
    return this.play(leaving(gone, to))
  }
  marks(marks: readonly Mark[] = []): void {
    this.marked = [...marks]
    this.draw()
  }
  territory(land: Territory | null): void {
    this.land = land
    this.draw()
  }
  /** Камень под указателем. */
  ghost(point: Point | null, color: Color = 'B'): void {
    if (this.hint?.point === (point ?? undefined) && (!point || this.hint?.color === color)) return
    this.hint = point ? { point, color } : null
    this.draw()
  }

  private play(motion: Motion): Promise<void> {
    if (this.options.calm?.() || !this.frame) {
      this.draw()
      return Promise.resolve()
    }
    return new Promise((finish) => {
      const run: Running = { ...motion, start: performance.now(), finish }
      this.running.push(run)
      cancelAnimationFrame(this.tick)
      this.step()
      // Вкладка в фоне: кадров нет, а партия идёт дальше.
      setTimeout(
        () => {
          if (!this.running.includes(run)) return
          this.running = this.running.filter((other) => other !== run)
          finish()
          this.draw()
        },
        lengthOf(motion) + 120,
      )
    })
  }
  private step = (): void => {
    const now = performance.now()
    this.running = this.running.filter((run) => {
      if (now - run.start >= run.ms) run.finish()
      return now - run.start < lengthOf(run)
    })
    this.draw(now)
    if (this.running.length) this.tick = requestAnimationFrame(this.step)
  }

  private penOf(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
    const pen = canvas.getContext('2d')!
    const shift = this.pad * this.density
    pen.setTransform(this.density, 0, 0, this.density, shift, shift)
    pen.clearRect(-this.pad, -this.pad, 1e4, 1e4)
    return pen
  }
  /** Тело доски и линии. */
  private paint(stretch = false): void {
    if (!this.frame) return
    const { frame, density, boardLook } = this
    if (!stretch || !this.wood) this.wood = woodTexture(boardLook, { ...frame, density })
    drawPlank(this.penOf(this.base), frame, boardLook, this.wood, density)
    this.draw()
  }
  /** Камни и метки. Вызывать и после смены темы: метки её цвета. */
  draw(now = performance.now()): void {
    if (!this.frame) return
    const css = getComputedStyle(this.host)
    const accent = css.getPropertyValue('--accent').trim() || '#f2603c'
    drawTop(this.penOf(this.top), {
      frame: this.frame,
      density: this.density,
      board: this.boardLook,
      looks: this.stoneLook,
      colors: { accent, deep: css.getPropertyValue('--accent-ink').trim() || accent },
      stones: this.stones,
      running: this.running,
      marks: this.marked,
      land: this.land,
      hint: this.hint,
      last: this.last,
      now,
    })
  }
}
