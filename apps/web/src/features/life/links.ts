// Страницы раздела это настоящие ссылки: их можно открыть в новой вкладке.
import type { MouseEvent } from 'react'
import { formatRoute, go, hrefOf, type Route } from '../../nav/index.ts'

const linkTo = (route: Route) => ({
  href: hrefOf(formatRoute(route)),
  onClick(event: MouseEvent) {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.button) return
    event.preventDefault()
    go(route)
  },
})
export const toDrills = () => linkTo({ screen: 'drills' })
export const toLife = () => linkTo({ screen: 'drills', life: true })
