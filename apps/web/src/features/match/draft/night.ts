// Ночь за столом: тёмные листы и приглушённые стол с доской. Цвета района при этом не меняются.
import { findTheme, type ThemeColors } from '@tropa/ui'
import type { CSSProperties } from 'react'
import { useSettings } from '../../../model/index.ts'
import { useMedia } from '../../../platform/index.ts'
import type { NightChoice } from './scenarios.ts'
import { stonePaint } from './stone-paint.ts'

export const NIGHT = {
  ground: '#14171F',
  ground2: '#1A1E28',
  cloth: '#3F6699',
  cloth2: '#2C4A72',
  'cloth-ink': '#FFFFFF',
  accent: '#E8935C',
  'accent-2': '#AD6537',
  'accent-ink': '#2E1405',
  ink: '#E8EAF1',
  soft: '#A9B1C3',
  paper: '#222633',
  paper2: '#2D3242',
  line: '#434A5E',
} satisfies Partial<ThemeColors>

/** Во сколько раз темнее рисунок стола. Тем же числом темнеет и цвет строки с часами. */
const TABLE_LIGHT = 0.38
const nightStyle = {
  ...Object.fromEntries(Object.entries(NIGHT).map(([name, color]) => [`--${name}`, color])),
  '--edge': '#0E1118',
  '--stone-rim-night': '#7C859B',
  '--scene-filter': `brightness(${TABLE_LIGHT}) saturate(0.8)`,
  '--board-filter': 'brightness(0.8)',
  colorScheme: 'dark',
} as CSSProperties

export const useIsNight = (choice: NightChoice): boolean =>
  useMedia('(prefers-color-scheme: dark)') ? choice !== 'off' : choice === 'on'

/** Тон и цвета всего стола. Днём они приходят от района. */
export function useStageLook(choice: NightChoice) {
  const isNight = useIsNight(choice)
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
