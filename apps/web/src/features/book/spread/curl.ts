// Бумажный лист: отходит с нижнего угла, гнётся и ложится на другую сторону.
// Что на нём, решает тот, кто его берёт.
import { BELOW, bendAt, type Matrix, spanOf, wedgeShape, WEDGES } from './bend.ts'
import styles from './Spread.module.css'

export type By = 1 | -1
/** Кусок страницы: правая она в книге или левая и где кусок на ней стоит. */
export interface Piece {
  isRight: boolean
  x: number
  y: number
  width: number
  /** Попадает ли сюда то, что стоит на странице: от сгиба near и far, сверху top и bottom. */
  sees(near: number, far: number, top: number, bottom: number): boolean
}
interface Wedge {
  /** Лицо и оборот: видно из них то, что повёрнуто к нам. */
  sides: readonly [HTMLElement, HTMLElement]
  over: string
  faces: readonly [HTMLElement, HTMLElement]
  /** Тени у ближней и у дальней границы клина, на обеих сторонах. */
  shades: readonly (readonly HTMLElement[])[]
  /** Расстояние от сгиба. */
  x: number
  y: number
  width: number
  sees: Piece['sees']
}

const TIME = 950
/** Лёг и растворился: сгибы бумаги пропадают плавно, а не рывком. */
const MELT = 160
/** Клинья заходят друг на друга на волос: между ними не видно щелей. */
const OVERLAP = 0.006
const nextFrame = () => new Promise(requestAnimationFrame)
/** Лист берут плавно и опускают мягче, чем взяли. */
const ease = (t: number) => (t < 0.45 ? (t / 0.45) ** 2 * 0.45 : 1 - ((1 - t) / 0.55) ** 2 * 0.55)

export class Curl {
  /** Лежит на всей книге. */
  readonly root = make('flip')
  private readonly casts = [make('cast'), make('cast')] as const
  private readonly wedges: Wedge[]
  private readonly half: number
  private readonly height: number
  private readonly by: By

  constructor(leaves: HTMLElement, by: By) {
    this.by = by
    this.half = leaves.clientWidth / 2
    this.height = leaves.clientHeight
    this.root.inert = true
    this.wedges = Array.from({ length: WEDGES }, (_, i) => this.wedge(i))
    const page = make('sheet')
    // Клинья лежат по порядку, ближние к углу выше: так лист и загибается. Считать глубину браузеру не нужно,
    // на почти лежащих рядом плоскостях он от этого встаёт на секунду.
    page.append(...this.wedges.flatMap(({ sides }) => sides))
    this.root.append(...this.casts, page)
  }
  get isHere(): boolean {
    return this.root.isConnected
  }
  get tall(): number {
    return this.height / this.half
  }
  /** Печать на лицевой стороне листа или на обороте. */
  print(side: 'front' | 'reverse', print: (face: HTMLElement, piece: Piece) => void): void {
    const isRight = side === 'front' ? this.by > 0 : this.by < 0
    for (const { faces, x, y, width, sees } of this.wedges)
      print(faces[side === 'front' ? 0 : 1], {
        isRight,
        x: isRight ? x : this.half - x - width,
        y,
        width,
        sees,
      })
  }
  /** part: доля пути от 0 до 1. */
  set(part: number): void {
    const { by, half } = this
    const { wedges, corner, top } = bendAt(part, this.tall)
    this.wedges.forEach(({ sides, over, shades }, i) => {
      const { turn, shade } = wedges[i]!
      const matrix = matrixOf(turn, by)
      sides[0].style.transform = matrix
      sides[1].style.transform = `${matrix} ${over}`
      for (const [far, faces] of shades.entries()) {
        const beside = wedges[i + (far ? 1 : -1)]?.shade ?? shade
        for (const face of faces) face.style.opacity = ((shade + beside) / 2).toFixed(3)
      }
    })
    // Тень листа на обеих страницах под ним: чем выше лист, тем она шире.
    this.casts.forEach((cast, i) => {
      const side = i ? -1 : 1
      const width = Math.max(0, Math.min(1, corner * side + top * 0.5)) * half
      cast.style.cssText = `width:${width}px;left:${half}px;opacity:${Math.min(1, top * 1.4)};transform:scaleX(${side * by})`
    })
  }
  async fly(from: number, to: number): Promise<void> {
    const time = TIME * Math.max(0.35, Math.abs(to - from))
    const start = performance.now()
    let part = 0
    while (part < 1 && this.isHere) {
      part = Math.max(0, Math.min(1, ((await nextFrame()) - start) / time))
      this.set(from + (to - from) * ease(part))
    }
  }
  async melt(): Promise<void> {
    if (this.isHere)
      await this.root
        .animate({ opacity: [1, 0] }, { duration: MELT, fill: 'forwards' })
        .finished.catch(() => {})
    this.remove()
  }
  remove(): void {
    this.root.remove()
  }

  private wedge(i: number): Wedge {
    const { half, height, by } = this
    const apex = height * (1 + BELOW)
    const shape = wedgeShape(i, this.tall, OVERLAP).map(([x, y]) => [x * half, apex + y * half] as const)
    const [xs, ys] = [shape.map(([x]) => x), shape.map(([, y]) => y)]
    // Края клина на целых пикселях: иначе каждый рисуется со своим сдвигом, и линии доски рвутся.
    const [x, y] = [Math.floor(Math.min(...xs)), Math.floor(Math.min(...ys))]
    const [width, tall] = [Math.ceil(Math.max(...xs)) - x, Math.ceil(Math.max(...ys)) - y]
    const origin = by > 0 ? -x : width + x
    const box =
      `width:${width}px;height:${tall}px;top:${y}px;left:${by > 0 ? half + x : half - x - width}px;` +
      `transform-origin:${origin}px ${apex - y}px`
    // Оборот: та же полоска бумаги, повёрнутая вокруг своей середины.
    const middle = width / 2 - origin
    const over = `translateX(${middle}px) rotateY(180deg) translateX(${-middle}px)`
    // Тень идёт по кругу от вершины, поэтому на границе клиньев она одна и та же и границ не видно.
    const [near, step] = [(spanOf(this.tall) * i) / WEDGES, spanOf(this.tall) / WEDGES]
    const side = (name: string, isRight: boolean) => {
      const face = make(name)
      const points = shape.map(([px, py]) => `${isRight ? px - x : width - px + x}px ${py - y}px`)
      face.style.cssText = box
      face.style.clipPath = `polygon(${points.join()})`
      const page = make('print')
      const dims = [false, true].map((isFar) => {
        const dim = make('dim')
        const start = isRight ? near : -near - step
        const stops =
          isFar === isRight
            ? `transparent 0, var(--dim) ${step}rad 180deg, transparent 0`
            : `var(--dim) 0, transparent ${step}rad 180deg, var(--dim) 0`
        dim.style.backgroundImage = `conic-gradient(from ${start}rad at ${isRight ? -x : width + x}px ${apex - y}px, ${stops})`
        return dim
      })
      face.append(page, ...dims)
      return { face, page, dims }
    }
    const [front, reverse] = [side('front', by > 0), side('reverse', by < 0)]
    const faces = [front.page, reverse.page] as const
    const shades = [
      [front.dims[0]!, reverse.dims[0]!],
      [front.dims[1]!, reverse.dims[1]!],
    ] as const
    const angle = (from: number, down: number) => Math.atan(from / (apex - down))
    const sees: Piece['sees'] = (from, to, top, bottom) =>
      angle(to, bottom) >= near && angle(from, top) <= near + step + OVERLAP
    const sides = [front.face, reverse.face] as const
    return { sides, over, faces, shades, x, y, width, sees }
  }
}
/** Левый лист тот же правый, только в зеркале. */
function matrixOf([a, b, c]: Matrix, by: By): string {
  const rows = [
    [a[0], a[1] * by, a[2] * by],
    [b[0] * by, b[1], b[2]],
    [c[0] * by, c[1], c[2]],
  ]
  const columns = [0, 1, 2].map((j) => [...rows.map((row) => row[j]!.toFixed(6)), 0].join())
  return `matrix3d(${columns.join()},0,0,0,1)`
}

export function make(name: string): HTMLDivElement {
  const node = document.createElement('div')
  node.className = styles[name]!
  return node
}
