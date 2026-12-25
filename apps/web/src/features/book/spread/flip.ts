// Лист книги переворачивается со словами: спереди страница, с которой уходят, на обороте соседняя.
import { flushSync } from 'react-dom'
import { prefersCalm } from '../../../platform/index.ts'
import styles from './Spread.module.css'
import { withoutTurn } from './use-turn.ts'

export interface Turn {
  /** Открыть соседний разворот. */
  go(): void
  /** Показать его на копии книги. Нет: пока лист держат, оборот пустой. */
  peek?(copy: HTMLElement): void
}
type By = 1 | -1

const TIME = 560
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
      const reach = Math.max(-1, Math.min(1, (x - spine) / (from - spine)))
      sheet.set((done = Math.acos(reach) / Math.PI))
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
  await sheet.fly(from, 1)
  sheet.remove()
}

function peekAt(leaves: HTMLElement, { peek }: Turn): HTMLElement {
  const copy = copyOf(leaves)
  if (peek) peek(copy)
  else copy.querySelectorAll('[data-page]').forEach((page) => page.replaceChildren())
  return copy
}
/** Копия книги вместе с нарисованными досками. */
function copyOf(leaves: HTMLElement): HTMLElement {
  const copy = leaves.cloneNode(true) as HTMLElement
  const drawn = leaves.querySelectorAll('canvas')
  copy.querySelectorAll('canvas').forEach((canvas, i) => {
    if (drawn[i]!.width && drawn[i]!.height) canvas.getContext('2d')!.drawImage(drawn[i]!, 0, 0)
  })
  copy.querySelectorAll('[data-corner], [data-flip]').forEach((node) => node.remove())
  delete copy.dataset['leaves']
  copy.inert = true
  return copy
}

/** Летящий лист и две неподвижные половины под ним: прежняя и та, что открывается. */
class Sheet {
  private readonly root = make('flip')
  private readonly page = make('sheet')
  private readonly half: number
  private readonly full: { width: number; height: number }
  private readonly by: By

  constructor(leaves: HTMLElement, by: By, before: HTMLElement, after?: HTMLElement) {
    this.by = by
    this.full = { width: leaves.clientWidth, height: leaves.clientHeight }
    this.half = this.full.width / 2
    this.root.dataset['flip'] = ''
    this.root.inert = true
    this.page.style.cssText = `width:${this.half}px;left:${by > 0 ? this.half : 0}px;transform-origin:${by > 0 ? 0 : 100}% 50%`
    // Прежняя страница по другую сторону сгиба лежит, пока лист её не накроет.
    this.root.append(this.side('still', before, by < 0), this.page)
    this.page.append(this.side('front', copyOf(before), by > 0))
    if (after) this.turnOver(after)
    else this.root.prepend(this.side('still', copyOf(before), by > 0))
    leaves.append(this.root)
  }
  get isHere(): boolean {
    return this.root.isConnected
  }
  /** Что на обороте и что под листом. */
  turnOver(after: HTMLElement): void {
    if (this.root.childElementCount > 2) this.root.firstElementChild!.remove()
    this.root.prepend(this.side('still', copyOf(after), this.by > 0))
    this.page.append(this.side('reverse', after, this.by < 0))
  }
  /** part: доля пути от 0 до 1. */
  set(part: number): void {
    this.page.style.transform = `rotateY(${-180 * part * this.by}deg)`
    this.root.style.setProperty('--dim', `${Math.sin(Math.PI * part)}`)
  }
  async fly(from: number, to: number): Promise<void> {
    const time = TIME * Math.max(0.35, Math.abs(to - from))
    const start = performance.now()
    let part = 0
    while (part < 1 && this.isHere) {
      part = Math.min(1, ((await nextFrame()) - start) / time)
      const eased = part < 0.5 ? 2 * part * part : 1 - 2 * (1 - part) ** 2
      this.set(from + (to - from) * Math.max(0, eased))
    }
  }
  remove(): void {
    this.root.remove()
  }
  /** Половина книги: правая или левая. */
  private side(kind: 'still' | 'front' | 'reverse', copy: HTMLElement, isRight: boolean): HTMLElement {
    const box = make(kind)
    box.style.width = `${this.half}px`
    if (kind === 'still') box.style.left = `${isRight ? this.half : 0}px`
    copy.style.cssText = `width:${this.full.width}px;height:${this.full.height}px;margin:0 0 0 ${isRight ? -this.half : 0}px`
    box.append(copy)
    return box
  }
}
function make(name: string): HTMLDivElement {
  const node = document.createElement('div')
  node.className = styles[name]!
  return node
}
