// Чаши у левого края доски: сверху соперник, снизу игрок. В крышке лежат снятые камни.
import { type Color, otherColor } from '@tropa/go'
import { drawBowl } from '../matter/bowl.ts'
import type { BoardView } from '../view/BoardView.ts'
import type { Bowls } from './types.ts'

type Place = [x: number, y: number]
type Who = 'me' | 'foe'

/** Доска ближе к краю: чаша вышла бы с пуговицу. */
const LEAST_ROOM = 100

export class BowlsLayer {
  readonly canvas = document.createElement('canvas')
  private readonly host: HTMLElement
  private readonly seat: HTMLElement
  private readonly view: BoardView
  private shown: Bowls | null = null

  constructor(host: HTMLElement, seat: HTMLElement, view: BoardView) {
    this.host = host
    this.seat = seat
    this.view = view
  }
  show(bowls: Bowls | null): boolean {
    this.shown = bowls
    return this.draw()
  }

  /** На узком окне чашам нет места. */
  private get fits(): boolean {
    const { clientWidth, clientHeight } = this.host
    return clientWidth > 1100 && clientHeight > 640 && this.seat.offsetLeft >= LEAST_ROOM
  }
  private layout() {
    const { offsetLeft } = this.seat
    const edge = offsetLeft + (this.view.frame?.x ?? 0)
    const height = this.host.clientHeight
    const r = Math.min(68, offsetLeft * 0.37)
    const x = Math.max(edge / 2, edge - r - 42)
    const bowl: Record<Who, Place> = { foe: [x, 96 + r], me: [x, height - 96 - r] }
    const lid: Record<Who, Place> = { foe: [x, 96 + r * 2.95], me: [x, height - 96 - r * 2.95] }
    return { width: x + r * 1.6, height, r, bowl, lid }
  }

  /** Возвращает, видны ли чаши. */
  draw(): boolean {
    const bowls = this.fits ? this.shown : null
    this.canvas.hidden = !bowls
    if (!bowls) return false
    const { width, height, r, bowl, lid } = this.layout()
    const density = Math.min(2, devicePixelRatio || 1)
    const pen = this.canvas.getContext('2d')!
    this.canvas.width = width * density
    this.canvas.height = height * density
    this.canvas.style.width = `${width}px`
    this.canvas.style.height = `${height}px`
    pen.setTransform(density, 0, 0, density, 0, 0)
    const same = { stones: this.view.stoneLook, wood: this.view.boardLook.face, density }
    for (const who of ['foe', 'me'] as const) {
      const color = bowls[who]
      const captured = bowls.captured?.[color] ?? 0
      const [lidX, lidY] = lid[who]
      drawBowl(pen, { ...same, x: lidX, y: lidY, r: r * 0.86, color: otherColor(color), captured })
      const [x, y] = bowl[who]
      drawBowl(pen, { ...same, x, y, r, color })
    }
    return true
  }

  /** Камень соперника летит из его чаши. Свой игрок кладёт сам. */
  from(color: Color): { x: number; y: number } | undefined {
    if (!this.shown || this.canvas.hidden || color !== this.shown.foe) return undefined
    return this.inSeat(this.layout().bowl.foe)
  }
  /** Снятые камни летят в крышку того, кто их снял. */
  lidFor(captured: Color): { x: number; y: number } | undefined {
    if (!this.shown || this.canvas.hidden) return undefined
    return this.inSeat(this.layout().lid[captured === this.shown.me ? 'foe' : 'me'])
  }
  private inSeat([x, y]: Place) {
    return { x: x - this.seat.offsetLeft, y: y - this.seat.offsetTop }
  }
}
