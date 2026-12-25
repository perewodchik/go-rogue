// Перелистывание: поверх разворота ложится чистый лист, гнётся и переворачивается через сгиб.
import { type RefObject, useLayoutEffect, useRef } from 'react'
import { prefersCalm } from '../../../platform/index.ts'
import { Curl } from './curl.ts'
import styles from './Spread.module.css'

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
    if (isSameBook && was.at !== at && !isQuiet && !prefersCalm()) void turn(sheet.current, at > was.at)
    return () => {
      last = { book, at, left: performance.now() }
    }
  }, [book, at])
  return sheet
}

async function turn(place: HTMLElement | null, isOnward: boolean): Promise<void> {
  if (!place?.clientWidth) return
  const sheet = new Curl(place, isOnward ? 1 : -1)
  for (const side of ['front', 'reverse'] as const)
    sheet.print(side, (face) => face.classList.add(styles['blank']!))
  sheet.set(0)
  place.replaceChildren(sheet.root)
  await sheet.fly(0, 1)
  await sheet.melt()
}
