// Шесть районов это один день: утро, полдень, после дождя, закат, снег в сумерках, ночь.
import { market } from './market.ts'
import { port } from './port.ts'
import { salon } from './salon.ts'
import { school } from './school.ts'
import { tea } from './tea.ts'
import { temple } from './temple.ts'
import type { Theme } from './theme.ts'

export { applyTheme, defineTheme, type Theme, type ThemeColors } from './theme.ts'

export const themes: readonly Theme[] = [tea, market, temple, port, school, salon]
export const findTheme = (id: string): Theme => themes.find((theme) => theme.id === id) ?? tea
