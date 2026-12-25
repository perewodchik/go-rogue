import { findTheme } from '@tropa/ui'
import { useEffect, useInsertionEffect } from 'react'
import { type Route, usePlace } from '../nav/index.ts'

/** Глава учебника или записка. c1, c2: оглавление, это ещё не чтение. */
export function isReading(route: Route): boolean {
  if (route.screen !== 'book' || route.place.shelf === 'all') return false
  const at = route.place.shelf === 'manual' ? route.place.page : route.place.at
  return !!at && !/^c\d+$/.test(at)
}

/** Края экрана телефона: строка с часами цвета страницы под ней, снизу за чтением нет меню. */
export function useScreenEdges(): void {
  const { route, activity, visit } = usePlace()
  const reading = !activity && isReading(route)
  // Раньше прокрутки на прежнее место: от меню зависит высота страницы.
  useInsertionEffect(() => {
    document.documentElement.toggleAttribute('data-reading', reading)
  }, [reading])
  const isTrail = !activity && route.screen === 'trail'
  const top = !activity ? 'ground' : 'ground2'
  // Без списка: район и цвета меняются и без перехода. Тот же цвет второй раз не ставится.
  useEffect(() => {
    if (!isTrail) return paintStatusBar(top)
    const page = document.querySelector('main')!
    const look = () => {
      const sky = page.querySelector('[data-land] > header')
      paintStatusBar(sky && sky.getBoundingClientRect().bottom <= 0 ? 'ground' : 'sky')
    }
    look()
    page.addEventListener('scroll', look, { passive: true })
    return () => page.removeEventListener('scroll', look)
  })
  // Новая страница: айфон снимает цвет заново и мог взять чужой.
  useEffect(() => () => void (painted = ''), [visit])
}

let painted = ''
/**
 * iOS с 26-й версии не читает theme-color. Цвет строки с часами она берёт у закреплённой непрозрачной полосы
 * у верхнего края и только тогда, когда такая полоса появилась или исчезла. Поэтому кладём её на два кадра.
 */
function paintStatusBar(name: 'sky' | 'ground' | 'ground2'): void {
  // Не со страницы: там цвета района сменяются плавно, и попался бы промежуточный.
  const color = findTheme(document.documentElement.dataset['theme']!).colors[name]
  if (color === painted) return
  painted = color
  document.querySelector<HTMLMetaElement>('meta[name=theme-color]')!.content = color
  if (!matchMedia('(display-mode: standalone)').matches) return
  const strip = document.createElement('div')
  strip.style.cssText = `position:fixed;inset:0 0 auto;height:16px;z-index:99;pointer-events:none;background:${color}`
  document.body.append(strip)
  requestAnimationFrame(() => requestAnimationFrame(() => strip.remove()))
}
