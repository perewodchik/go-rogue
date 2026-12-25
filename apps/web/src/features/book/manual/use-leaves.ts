// Сколько разворотов занял текст статьи и какой открыт. Текст раскладывает по страницам сам CSS, колонками.
import { type RefObject, useLayoutEffect, useRef, useState } from 'react'
import { useIsWide } from '../spread/use-is-wide.ts'

interface Leaves {
  flow: RefObject<HTMLDivElement | null>
  /** Стоит за последним словом: по нему видно, где текст кончился. */
  end: RefObject<HTMLDivElement | null>
  leaf: number
  /** На узком экране ноль: там лента, листать нечего. */
  count: number
  turn(by: 1 | -1): void
  /** Клавиатура ушла к кнопке на другом развороте: открываем его. */
  follow(target: Element): void
}

export function useLeaves(): Leaves {
  const isWide = useIsWide()
  const flow = useRef<HTMLDivElement>(null)
  const end = useRef<HTMLDivElement>(null)
  const [leaf, setLeaf] = useState(0)
  const [count, setCount] = useState(0)
  useLayoutEffect(() => {
    const text = flow.current!
    const measure = () => {
      const next = isWide ? leafOf(text, end.current!) + 1 : 0
      setCount(next)
      setLeaf((now) => Math.max(0, Math.min(now, next - 1)))
    }
    measure()
    const watcher = new ResizeObserver(measure)
    watcher.observe(text)
    void document.fonts.ready.then(measure)
    return () => watcher.disconnect()
  }, [isWide])
  const show = (next: number) => next >= 0 && next < count && setLeaf(next)
  return {
    flow,
    end,
    leaf,
    count,
    turn: (by) => show(leaf + by),
    follow: (target) => show(leafOf(flow.current!, target)),
  }
}

/** Сдвиг открытого разворота одинаков у текста и у места в нём, поэтому в разности его нет. */
function leafOf(flow: HTMLElement, place: Element): number {
  const { left, width } = flow.getBoundingClientRect()
  return Math.floor((place.getBoundingClientRect().left - left) / width)
}
