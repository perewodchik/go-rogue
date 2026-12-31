// Светло или темно: по выбору человека, а в режиме «Авто» как в телефоне или на компьютере.
import { findTheme, neutral, type Theme, withNeutral } from '@tropa/ui'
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
/** Чьими цветами красить страницу или стол: выбранная в мастерской общая схема заменяет район. */
export const pageTheme = (chosen: string, district: string): string =>
  chosen === neutral.id ? chosen : district
/** Кусок с пейзажем района: при общей схеме меню, карточки и буквы на нём общие. */
export const landTheme = (theme: Theme): Theme =>
  getSettings().theme === neutral.id ? withNeutral(theme) : theme
/** Тропа ночью не темнеет: у каждого района своё время суток, при тёмной теме оно чуть приглушено. */
export const trailTheme = (id: string, isNight = isNightNow()): Theme => {
  const theme = findTheme(id)
  return landTheme(isNight ? theme.evening : theme)
}
