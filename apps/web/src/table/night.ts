// Ночь за столом: тёмные листы и приглушённые стол с доской. Цвета района при этом не меняются.
import type { ThemeColors } from '@tropa/ui'
import type { CSSProperties } from 'react'
import { useSettings } from '../model/index.ts'
import { useMedia } from '../platform/index.ts'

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
export const TABLE_LIGHT = 0.38
export const nightStyle = {
  ...Object.fromEntries(Object.entries(NIGHT).map(([name, color]) => [`--${name}`, color])),
  '--edge': '#0E1118',
  '--stone-rim-night': '#7C859B',
  '--scene-filter': `brightness(${TABLE_LIGHT}) saturate(0.8)`,
  '--board-filter': 'brightness(0.8)',
  colorScheme: 'dark',
} as CSSProperties

export function useIsNight(): boolean {
  const { tone } = useSettings()
  const isDarkOutside = useMedia('(prefers-color-scheme: dark)')
  return tone === 'auto' ? isDarkOutside : tone === 'dark'
}
