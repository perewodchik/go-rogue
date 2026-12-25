// Перелистывание: поверх разворота на полсекунды ложится чистый лист и переворачивается через сгиб.
import { type RefObject, useLayoutEffect, useRef } from 'react'
import { prefersCalm } from '../../../platform/index.ts'

const TIME = 520
/** Книгу закрыли раньше: открытая заново, она не листается с прежнего места. */
const FORGET = 300

/** Лист уже летит вместе со словами: пустой поверх него не нужен. */
let isQuiet = false
export function withoutTurn(act: () => void): void {
  isQuiet = true
  try {
    act()
  } finally {
    isQuiet = false
  }
}

let last = { book: '', at: 0, left: 0 }

export function useTurn(book: string, at: number): RefObject<HTMLDivElement | null> {
  const sheet = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const was = last
    last = { book, at, left: Infinity }
    const isSameBook = was.book === book && performance.now() - was.left < FORGET
    if (isSameBook && was.at !== at && !isQuiet && !prefersCalm()) turn(sheet.current, at > was.at)
    return () => {
      last = { book, at, left: performance.now() }
    }
  }, [book, at])
  return sheet
}

function turn(sheet: HTMLElement | null, isOnward: boolean): void {
  const [from, to] = isOnward ? ['0deg', '-180deg'] : ['-180deg', '0deg']
  sheet?.animate(
    [
      { visibility: 'visible', opacity: 1, transform: `rotateY(${from})` },
      { visibility: 'visible', opacity: 1, transform: `rotateY(${to})`, offset: 0.86 },
      { visibility: 'visible', opacity: 0, transform: `rotateY(${to})` },
    ],
    { duration: TIME, easing: 'cubic-bezier(0.45, 0.05, 0.4, 1)' },
  )
}
