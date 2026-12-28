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
export const toDrills = () => linkTo({ screen: 'drills' })
/** Занятие или курс. Без имени: оглавление первого курса. */
export const toCourse = (lesson?: string) =>
  linkTo({ screen: 'drills', course: true, ...(lesson && { lesson }) })
