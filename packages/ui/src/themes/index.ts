// Районы это один день: утро, полдень, после дождя, закат, снег в сумерках, ночь и час перед рассветом.
import { hall } from './hall.ts'
import { market } from './market.ts'
import { navy } from './navy.ts'
import { neutral } from './neutral.ts'
import { port } from './port.ts'
import { salon } from './salon.ts'
import { school } from './school.ts'
import { tea } from './tea.ts'
import { temple } from './temple.ts'
import type { Theme } from './theme.ts'

export { multiply } from './multiply.ts'
export { neutral, withScheme } from './neutral.ts'
export { applyTheme, defineTheme, type Theme, type ThemeColors } from './theme.ts'

/** Схемы без района: их выбирают вместе со столом. */
export const schemes: readonly Theme[] = [neutral, navy]
export const themes: readonly Theme[] = [tea, market, temple, port, school, salon, hall]
export function findTheme(id: string, isNight = false): Theme {
  const theme = [...themes, ...schemes].find((theme) => theme.id === id) ?? tea
  return isNight ? theme.night : theme
}
