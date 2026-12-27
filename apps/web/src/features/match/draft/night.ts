// Цвета ночного стола, которые нужны вокруг него: строка с часами, подложка страницы.
import { findTheme } from '@tropa/ui'
import { useSettings } from '../../../model/index.ts'
import { NIGHT, nightStyle, TABLE_LIGHT, useIsNight } from '../../../table/index.ts'
import { stonePaint } from './stone-paint.ts'

/** Тон и цвета всего стола. Днём они приходят от района. */
export function useStageLook() {
  const isNight = useIsNight()
  const { stones } = useSettings()
  const own = stonePaint(stones)
  return isNight ? { 'data-tone': 'dark', style: { ...nightStyle, ...own } } : { style: own }
}

/** Цвет #rrggbb или имя из темы, каким он станет ночью. */
export function dimmed(color: string): string {
  if (!color.startsWith('#')) return NIGHT.ground2
  const parts = [1, 3, 5].map((at) => Math.round(parseInt(color.slice(at, at + 2), 16) * TABLE_LIGHT))
  return `#${parts.map((part) => part.toString(16).padStart(2, '0')).join('')}`
}
/** Цвет верхнего листа: им же закрашено то, что айфон показывает вокруг страницы. */
export const paperOf = (district: string, isNight: boolean): string =>
  isNight ? NIGHT.paper : findTheme(district).colors.paper
