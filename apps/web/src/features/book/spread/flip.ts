// Лист книги переворачивается со словами и гнётся, как бумага.
// Спереди страница, с которой уходят, на обороте соседняя.
import { flushSync } from 'react-dom'
import { prefersCalm } from '../../../platform/index.ts'
import { partFor } from './bend.ts'
import { type By, Curl, make, type Piece } from './curl.ts'
import styles from './Spread.module.css'
import { withoutTurn } from './use-turn.ts'

export interface Turn {
  /** Как назвать стрелку. Нет имени: «Дальше» или «Назад». */
  name?: string
  /** Открыть соседний разворот. */
  go(): void
  /** Показать его на копии книги. Нет: пока лист держат, оборот пустой. */
  peek?(copy: HTMLElement): void
}

/** Дотянули до этой доли пути: отпущенный лист падает вперёд. */
const ENOUGH = 0.3

let flying: Sheet | null = null
const leavesOf = (node: Element): HTMLElement => node.closest<HTMLElement>('[data-leaves]')!
const nextFrame = () => new Promise(requestAnimationFrame)

/** Перелистнуть: новый разворот открывается сразу, а поверх летит лист. */
export function flipFrom(node: Element, by: By, turn: Turn): void {
  const leaves = leavesOf(node)
  flying?.remove()
  // У книги в одну страницу и с выключенным движением листа нет.
  if (prefersCalm() || !leaves || innerWidth <= 980) return turn.go()
  void land(leaves, by, turn, 0)
}

/** Лист взяли за уголок. from: где была мышь. */
export function grab(corner: Element, by: By, turn: Turn, from: number) {
  const leaves = leavesOf(corner)
  flying?.remove()
  const { left, width } = leaves.getBoundingClientRect()
  const spine = left + width / 2
  const sheet = (flying = new Sheet(leaves, by, copyOf(leaves), peekAt(leaves, turn)))
  let done = 0
  const cancel = () => void sheet.fly(done, 0).then(() => sheet.remove())
  return {
    move(x: number) {
      sheet.set((done = partFor((x - spine) / (from - spine), sheet.tall)))
    },
    drop() {
      if (done < ENOUGH) return cancel()
      sheet.remove()
      if (prefersCalm()) turn.go()
      else void land(leaves, by, turn, done)
    },
    cancel,
  }
}

async function land(leaves: HTMLElement, by: By, turn: Turn, from: number): Promise<void> {
  const before = copyOf(leaves)
  const main = leaves.closest('main')!
  withoutTurn(() => flushSync(turn.go))
  const now = main.querySelector<HTMLElement>('[data-leaves]')
  if (!now) return
  const sheet = (flying = new Sheet(now, by, before))
  sheet.set(from)
  // Доски нового разворота рисуются со следующим кадром, до этого виден прежний.
  await nextFrame()
  await nextFrame()
  if (!sheet.isHere) return
  sheet.turnOver(copyOf(now))
  // Лист сначала рисуется целиком, а потом летит: первые кадры не пропадают.
  await nextFrame()
  await nextFrame()
  await sheet.fly(from, 1)
  await sheet.melt()
}

function peekAt(leaves: HTMLElement, { peek }: Turn): HTMLElement {
  const copy = copyOf(leaves)
  if (peek) {
    peek(copy)
    // Соседний разворот приехал из-за края: меряем заново.
    copy.style.cssText = 'position:absolute;grid-area:auto;inset:0;margin:0;visibility:hidden'
    leaves.append(copy)
    mark(copy, copy)
    copy.remove()
  } else copy.querySelectorAll('[data-page]').forEach((page) => page.replaceChildren())
  return copy
}
/** Куски главы и доски. Каждый стоит на своём месте сам: лишний убрали, и ничего не сдвинулось. */
const PIECES = '[data-flow] > *, canvas'
/** Запомнить в копии, где что стоит: слева, справа, сверху, снизу. */
function mark(copy: HTMLElement, leaves: HTMLElement): void {
  const book = leaves.getBoundingClientRect()
  const pieces = copy.querySelectorAll<HTMLElement>(PIECES)
  leaves.querySelectorAll(PIECES).forEach((piece, i) => {
    const at = piece.getBoundingClientRect()
    const place = [at.left - book.left, at.right - book.left, at.top - book.top, at.bottom - book.top]
    pieces[i]!.dataset['place'] = place.join(' ')
  })
}
/** Копия книги вместе с нарисованными досками. isSeen: что из неё видно, остального в копии нет. */
function copyOf(leaves: HTMLElement, isSeen: (place: number[]) => boolean = () => true): HTMLElement {
  const copy = leaves.cloneNode(true) as HTMLElement
  if (leaves.isConnected) mark(copy, leaves)
  const drawn = leaves.querySelectorAll('canvas')
  const isExtra = ({ dataset }: HTMLElement) =>
    !!dataset['place'] && !isSeen(dataset['place'].split(' ').map(Number))
  copy.querySelectorAll('canvas').forEach((canvas, i) => {
    const board = drawn[i]!
    if (isExtra(canvas)) canvas.style.visibility = 'hidden'
    else if (board.width && board.height) canvas.getContext('2d')!.drawImage(board, 0, 0)
  })
  copy.querySelectorAll<HTMLElement>('[data-flow] > *').forEach((piece) => isExtra(piece) && piece.remove())
  const scrolled = leaves.querySelectorAll<HTMLElement>('[data-scroll]')
  copy.querySelectorAll<HTMLElement>('[data-scroll]').forEach((node, i) => {
    const top = scrolled[i]!.scrollTop || scrolled[i]!.dataset['top']
    if (top) node.dataset['top'] = `${top}`
  })
  copy.querySelectorAll('[data-turn], [data-ruler], [data-flip]').forEach((node) => node.remove())
  // Уголок на листе остаётся: иначе он пропадал бы на время полёта.
  copy.querySelectorAll('[data-corner]').forEach((node) => node.removeAttribute('data-corner'))
  delete copy.dataset['leaves']
  copy.inert = true
  return copy
}

/** Летящий лист и две неподвижные половины под ним: прежняя и та, что открывается. */
class Sheet extends Curl {
  private readonly full: { width: number; height: number }
  private readonly to: By
  private under: HTMLElement

  constructor(leaves: HTMLElement, by: By, before: HTMLElement, after?: HTMLElement) {
    super(leaves, by)
    this.to = by
    this.full = { width: leaves.clientWidth, height: leaves.clientHeight }
    this.root.dataset['flip'] = ''
    // Прежняя страница по другую сторону сгиба лежит, пока лист её не накроет.
    this.under = this.still(before, by > 0)
    this.root.prepend(this.under, this.still(before, by < 0))
    this.print('front', (face, piece) => this.put(face, before, piece))
    leaves.append(this.root)
    keepScroll(this.root)
    if (after) this.turnOver(after)
  }
  /** Что на обороте и что под листом. */
  turnOver(after: HTMLElement): void {
    const under = this.still(after, this.to > 0)
    this.under.replaceWith(under)
    this.under = under
    this.print('reverse', (face, piece) => this.put(face, after, piece))
    keepScroll(this.root)
  }
  /** Неподвижная половина книги: правая или левая. */
  private still(copy: HTMLElement, isRight: boolean): HTMLElement {
    const box = make('still')
    box.style.cssText = `width:${this.full.width / 2}px;left:${isRight ? this.full.width / 2 : 0}px`
    this.put(box, copy, { isRight, x: 0, y: 0, sees: () => true })
    return box
  }
  private put(box: HTMLElement, from: HTMLElement, { isRight, x, y, sees }: Omit<Piece, 'width'>): void {
    const { width, height } = this.full
    const start = x + (isRight ? width / 2 : 0)
    const copy = copyOf(from, ([left = 0, right = 0, top = 0, bottom = 0]) => {
      const [near, far] = isRight
        ? [left - width / 2, right - width / 2]
        : [width / 2 - right, width / 2 - left]
      return far > 0 && near < width / 2 && sees(near, far, top, bottom)
    })
    copy.querySelector(`:scope > .${styles[isRight ? 'left' : 'right']!}`)?.replaceChildren()
    copy.style.cssText = `width:${width}px;height:${height}px;margin:${-y}px 0 0 ${-start}px`
    box.replaceChildren(copy)
  }
}
/** Копия узла не помнит, докуда её прокрутили. */
function keepScroll(root: HTMLElement): void {
  for (const node of root.querySelectorAll<HTMLElement>('[data-top]'))
    node.scrollTop = Number(node.dataset['top'])
}
