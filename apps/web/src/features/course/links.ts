// Занятия это настоящие ссылки: их можно открыть в новой вкладке.
import type { MouseEvent } from 'react'
import { formatRoute, go, hrefOf, type Route } from '../../nav/index.ts'

function linkTo(route: Route) {
  return {
    href: hrefOf(formatRoute(route)),
    onClick(event: MouseEvent) {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.button) return
      event.preventDefault()
      go(route)
    },
  }
}
export const toKnowledge = () => linkTo({ screen: 'book', place: { shelf: 'all' } })
const courseRoute = (lesson?: string): Route => ({
  screen: 'drills',
  course: true,
  ...(lesson && { lesson }),
})
/** Занятие или курс. Без имени: оглавление первого курса. */
export const toCourse = (lesson?: string) => linkTo(courseRoute(lesson))
export const goCourse = (lesson?: string): void => go(courseRoute(lesson))
