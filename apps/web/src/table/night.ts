import { findScene } from '@tropa/board'
import { findTheme } from '@tropa/ui'
import { pageTheme, useIsNight, useSettings } from '../model/index.ts'

/** Во сколько раз темнее рисунок стола ночью. То же число стоит в --scene-filter. */
const TABLE_LIGHT = 0.38

/** Цвет #rrggbb, каким он станет ночью. */
export function dimmed(color: string): string {
  const parts = [1, 3, 5].map((at) => Math.round(parseInt(color.slice(at, at + 2), 16) * TABLE_LIGHT))
  return `#${parts.map((part) => part.toString(16).padStart(2, '0')).join('')}`
}

/** Цвет верхнего края стола: им красится строка с часами. home: сцена района, если своей не выбрали. */
export function useTableEdge(district: string, home: string): string {
  const { scene, light, theme } = useSettings()
  const isNight = useIsNight()
  const edge = findScene(scene === 'auto' ? home : scene).top?.[light ? 0 : 1]
  const paint = findTheme(pageTheme(theme, district), isNight)
  const color = edge ?? paint.colors.ground2
  // Салон и Верхний зал нарисованы тёмными, их рисунок не приглушают.
  return paint.dark && paint.dusk ? dimmed(color) : color
}
