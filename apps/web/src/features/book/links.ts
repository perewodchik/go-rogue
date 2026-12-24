// Страницы книги это настоящие ссылки: их можно открыть в новой вкладке.
import type { MouseEvent } from 'react'
import { type BookPlace, formatRoute, go, hrefOf, type Route } from '../../nav/index.ts'

export function linkTo(route: Route) {
  return {
    href: hrefOf(formatRoute(route)),
    onClick(event: MouseEvent) {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.button) return
      event.preventDefault()
      go(route)
    },
  }
}
export const toBook = (place: BookPlace) => linkTo({ screen: 'book', place })
export const toNote = (at?: string | number) =>
  toBook({ shelf: 'notes', ...(at !== undefined && { at: String(at) }) })
export const toPage = (page?: string) => toBook({ shelf: 'manual', ...(page && { page }) })
