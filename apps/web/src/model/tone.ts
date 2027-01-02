// Светло или темно: по выбору человека, а в режиме «Авто» как в телефоне или на компьютере.
import { findTheme, type Theme, withScheme } from '@tropa/ui'
import { useMedia } from '../platform/index.ts'
import { getSettings, useSettings } from './settings.ts'

const DARK = '(prefers-color-scheme: dark)'

export function useIsNight(): boolean {
  const { tone } = useSettings()
  const isDarkOutside = useMedia(DARK)
  return tone === 'auto' ? isDarkOutside : tone === 'dark'
}
export function isNightNow(): boolean {
  const { tone } = getSettings()
  return tone === 'auto' ? matchMedia(DARK).matches : tone === 'dark'
}
/** Цвета района такими, какие они сейчас: днём или ночью. */
export const themeNow = (id: string): Theme => findTheme(id, isNightNow())
/** Чьими цветами красить страницу или стол: схема, выбранная в мастерской, заменяет район. */
export const pageTheme = (chosen: string, district: string): string => (chosen === 'auto' ? district : chosen)
/** Район на тропе своими цветами, какую бы схему ни выбрали: камни, вывески и ворота это само место. */
export const placeTheme = (id: string, isNight = isNightNow()): Theme => {
  const theme = findTheme(id)
  return isNight ? theme.evening : theme
}
/** Кусок с пейзажем района: меню, карточки и буквы на нём выбранной схемы, земля и дорога свои. */
export function landTheme(theme: Theme): Theme {
  const chosen = getSettings().theme
  if (chosen === 'auto' || chosen === theme.id) return theme
  const scheme = findTheme(chosen)
  // Салон и Верхний зал тёмные всегда, их светлые буквы на дневной земле не видны. Их больше не предлагаем.
  return scheme.dark ? theme : withScheme(theme, scheme)
}
/** Тропа ночью не темнеет: у каждого района своё время суток, при тёмной теме оно чуть приглушено. */
export const trailTheme = (id: string, isNight = isNightNow()): Theme => landTheme(placeTheme(id, isNight))
