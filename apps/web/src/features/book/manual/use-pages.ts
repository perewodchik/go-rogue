// Глава на страницах книги: где стоит каждый кусок и какой разворот открыт. На узком экране это одна лента.
import { type RefObject, useLayoutEffect, useRef, useState } from 'react'
import { useIsWide } from '../spread/use-is-wide.ts'
import { fill, type Piece, type Placed, type Sheet } from './fill.ts'

interface Pages {
  /** Все куски главы подряд, по одному узлу на кусок. */
  flow: RefObject<HTMLDivElement | null>
  leaf: number
  /** Сколько разворотов. На узком экране ноль. */
  count: number
  /** На каком развороте стоит кусок. */
  leafAt(piece: number): number
  show(leaf: number): void
}
/** Где остановились: из-за стола возвращаются на тот же разворот. */
let last = { page: '', leaf: 0 }
/** Страницу листают назад: она откроется на последнем развороте. */
export const openAtEnd = (page: string): void => void (last = { page, leaf: Infinity })

export function usePages(id: string, lang: string): Pages {
  const isWide = useIsWide()
  const flow = useRef<HTMLDivElement>(null)
  const [leaf, setLeaf] = useState(() => (last.page === id ? last.leaf : 0))
  const [places, setPlaces] = useState<number[]>([])
  const count = isWide && places.length ? leavesTo(places.at(-1)!) : 0
  useLayoutEffect(() => {
    const text = flow.current!
    const lay = () => {
      if (!isWide) setPlaces((now) => gather(text, now))
      // Окно только что сузили: книга уже лентой, а эта раскладка ещё не знает.
      else if (text.clientHeight) setPlaces((now) => same(now, spreadOut(text)))
    }
    lay()
    const watcher = new ResizeObserver(lay)
    watcher.observe(text)
    void document.fonts.ready.then(lay)
    return () => watcher.disconnect()
  }, [isWide, lang])
  const open = Math.max(0, Math.min(leaf, count - 1))
  useLayoutEffect(() => {
    if (count) last = { page: id, leaf: open }
  }, [id, open, count])
  return {
    flow,
    leaf: open,
    count,
    leafAt: (piece) => Math.floor((places[piece] ?? 0) / 2),
    show: (next) => next >= 0 && next < count && setLeaf(next),
  }
}
const same = (was: number[], now: number[]): number[] => (was.join() === now.join() ? was : now)

function spreadOut(flow: HTMLElement): number[] {
  const nodes = [...flow.children] as HTMLElement[]
  const set = (node: HTMLElement, name: string, value: number | string) =>
    node.style.setProperty(name, `${value}`)
  for (const node of nodes) {
    set(node, '--board', '0px')
    node.style.removeProperty('--card')
  }
  const placed = growCards(flow, nodes)
  placed.forEach(({ page, y, board }, i) => {
    set(nodes[i]!, '--at', page)
    set(nodes[i]!, '--y', `${y}px`)
    set(nodes[i]!, '--board', `${board}px`)
  })
  return placed.map(({ page }) => page)
}
/** Доски памятки растут, пока она занимает столько же разворотов. Размер в пикселях. */
const BIGGEST_CARD = 200
const CARD_STEP = 8
function growCards(flow: HTMLElement, nodes: HTMLElement[]): Placed[] {
  const lay = () => {
    const { pieces, sheet } = measure(flow)
    return fill(pieces, sheet)
  }
  const first = lay()
  const cards = nodes.filter((node) => 'card' in node.dataset)
  if (!cards.length) return first
  const most = leavesTo(first.at(-1)!.page)
  const least = cards[0]!.firstElementChild!.clientWidth
  for (let size = BIGGEST_CARD; size > least; size -= CARD_STEP) {
    for (const card of cards) card.style.setProperty('--card', `${size}px`)
    const placed = lay()
    if (leavesTo(placed.at(-1)!.page) <= most && fits(placed, nodes, flow.clientHeight)) return placed
  }
  for (const card of cards) card.style.removeProperty('--card')
  return first
}
const fits = (placed: Placed[], nodes: HTMLElement[], height: number): boolean =>
  placed.every(({ y, board }, i) => y + board + nodes[i]!.offsetHeight <= height)

/** По бокам доски стоят стрелки ходов: 44 пикселя и просвет с каждой стороны. */
const ARROWS = 96
interface Measured {
  pieces: Piece[]
  sheet: Sheet
}
/** Размеры кусков. Доски перед этим должны быть нулевыми. */
export function measure(flow: HTMLElement): Measured {
  const nodes = [...flow.children] as HTMLElement[]
  const pieces = nodes.map((node) => ({
    rest: Math.ceil(node.getBoundingClientRect().height),
    hasBoard: 'board' in node.dataset,
    isGlued: 'glued' in node.dataset,
  }))
  return { pieces, sheet: { height: flow.clientHeight, width: nodes[0]!.clientWidth - ARROWS } }
}
const leavesTo = (page: number): number => Math.floor(page / 2) + 1
/** Сколько разворотов займёт глава. */
export const countLeaves = ({ pieces, sheet }: Measured): number => leavesTo(fill(pieces, sheet).at(-1)!.page)
function gather(flow: HTMLElement, now: number[]): number[] {
  for (const node of flow.children) node.removeAttribute('style')
  return now.length ? [] : now
}
