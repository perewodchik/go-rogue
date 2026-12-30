import { useEffect, useInsertionEffect } from 'react'
import { themeNow, trailTheme } from '../model/index.ts'
import { type Route, usePlace } from '../nav/index.ts'

/** Книга снята с полки: оглавление, глава, записка. */
export const isReading = (route: Route): boolean => route.screen === 'book' && route.place.shelf !== 'all'

/** Края экрана телефона: строка с часами цвета страницы под ней, снизу за чтением нет меню. */
export function useScreenEdges(): void {
  const { route, activity, visit, top } = usePlace()
  const reading = !activity && isReading(route)
  // Раньше прокрутки на прежнее место: от меню зависит высота страницы.
  useInsertionEffect(() => {
    document.documentElement.toggleAttribute('data-reading', reading)
  }, [reading])
  const isTrail = !activity && route.screen === 'trail'
  // Без списка: район и цвета меняются и без перехода. Тот же цвет второй раз не ставится.
  useEffect(() => {
    // Стол и место лежат поверх страницы и цвет называют сами. Стол бывает и без занятия: симуляция партии.
    if (top) return paintStatusBar(top)
    if (activity) return
    if (!isTrail) return paintStatusBar('ground')
    const page = document.querySelector('main')!
    const look = () => {
      const sky = page.querySelector('[data-land] > header')
      const name = sky && sky.getBoundingClientRect().bottom <= 0 ? 'ground' : 'sky'
      paintStatusBar(trailTheme(document.documentElement.dataset['theme']!).colors[name])
    }
    look()
    page.addEventListener('scroll', look, { passive: true })
    return () => page.removeEventListener('scroll', look)
  })
  // Вернулись в приложение или повернули экран: строку красят заново, а цвет за это время не менялся.
  useEffect(() => {
    const again = () => {
      if (document.hidden || !painted) return
      const color = painted
      painted = ''
      paintStatusBar(color)
    }
    addEventListener('resize', again)
    document.addEventListener('visibilitychange', again)
    return () => {
      removeEventListener('resize', again)
      document.removeEventListener('visibilitychange', again)
    }
  }, [])
  // Новая страница: айфон снимает цвет заново и мог взять чужой.
  useEffect(() => () => void (painted = ''), [visit])
}

let painted = ''
const STRIP_MS = 200
/**
 * iOS с 26-й версии не читает theme-color. Цвет строки с часами она берёт у закреплённой непрозрачной полосы
 * у верхнего края и только тогда, когда такая полоса появилась или исчезла. Поэтому кладём её ненадолго.
 * Двух кадров хватало айфону, а айпад рисует кадры вдвое чаще и полосу не замечал: меряем временем.
 * Если не заметил и так, возьмёт цвет подложки страницы: он тот же.
 */
function paintStatusBar(name: string): void {
  // Не со страницы: там цвета района сменяются плавно, и попался бы промежуточный.
  const { colors } = themeNow(document.documentElement.dataset['theme']!)
  const color = name in colors ? colors[name as keyof typeof colors] : name
  if (color === painted) return
  painted = color
  document.querySelector<HTMLMetaElement>('meta[name=theme-color]')!.content = color
  document.documentElement.style.setProperty('--status', color)
  if (!matchMedia('(display-mode: standalone)').matches) return
  const strip = document.createElement('div')
  strip.style.cssText = `position:fixed;inset:0 0 auto;height:16px;z-index:99;pointer-events:none;background:${color}`
  document.body.append(strip)
  setTimeout(() => strip.remove(), STRIP_MS)
}
