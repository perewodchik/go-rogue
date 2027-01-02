import { multiply } from './multiply.ts'

/** Цвета района. Каждый становится переменной CSS с тем же именем. */
export interface ThemeColors {
  /** Небо и земля пейзажа. */
  sky: string
  ground: string
  ground2: string
  road: string
  road2: string
  /** Полотна меню и выбранное в переключателях. */
  cloth: string
  cloth2: string
  'cloth-ink': string
  /** Главная кнопка и выбранная вкладка, их толщина, текст на них: белый в любой теме. */
  accent: string
  'accent-2': string
  'accent-ink': string
  /** Он же буквами, кольцом и чертой на карточке. В тёмной теме светлее, иначе не виден. */
  'accent-line': string
  /** Текст и второстепенный текст. */
  ink: string
  soft: string
  /** Карточка, вложенная поверхность, граница. */
  paper: string
  paper2: string
  line: string
}
interface Paints {
  id: string
  /** Название и время дня: ключи словаря. */
  name: string
  when: string
  dark: boolean
  colors: ThemeColors
}
export interface Theme extends Paints {
  /** На что умножается дневной рисунок. null: рисунок как есть. */
  dusk: string | null
  /** Она же ночью. У ночной и у всегда тёмных Салона и Верхнего зала это она сама. */
  night: Theme
  /** Тропа при тёмной теме: цвета дня чуть приглушены, а тёмный район и так ночной и не меняется. */
  evening: Theme
  /** Земля района, а всё остальное этой схемы: см. withScheme. */
  scheme?: string
}
/** Сквозь такое стекло видны рисунки мест при тёмной теме. Окна и фонари на них продолжают светить. */
const EVENING = '#D7D1CE'
/** Мелкий серый текст темнее фона под ним: иначе он сливался бы с приглушённой землёй. */
const SOFT = '#A3A2A6'
/** Буквы остаются чёткими, полотна и кнопки яркими. */
const DIMMED = ['sky', 'ground', 'ground2', 'road', 'road2', 'paper', 'paper2', 'line'] as const

const WHITE = '#FFFFFF'
type Given = 'accent-ink' | 'accent-line'
type DayColors = Omit<ThemeColors, Given> & { 'accent-line'?: string }
interface LightSource extends Omit<Paints, 'colors'> {
  dark: false
  colors: DayColors
  dusk: string
  /** Небо ночью то же, что на рисунке места, поэтому считается, а не подбирается. */
  night: Omit<ThemeColors, 'sky' | 'accent-ink'>
}
/** Темно в любое время: ещё сильнее при тёмной теме не темнеет. */
interface DarkSource extends Omit<Paints, 'colors'> {
  dark: true
  colors: DayColors
}
const fill = (colors: DayColors): ThemeColors => ({
  'accent-line': colors.accent,
  ...colors,
  'accent-ink': WHITE,
})

export function defineTheme(source: LightSource | DarkSource): Theme {
  if (source.dark) {
    const theme = { ...source, dusk: null, colors: fill(source.colors) } as Theme
    theme.night = theme.evening = theme
    return theme
  }
  const { dusk, night, ...rest } = source
  const day = { ...rest, colors: fill(rest.colors) }
  const dark = { ...day, dark: true, dusk } as Theme
  dark.colors = { sky: multiply(day.colors.sky, dusk), ...night, 'accent-ink': WHITE }
  dark.night = dark
  const theme = { ...day, dusk: null, night: dark } as Theme
  const colors = { ...day.colors }
  for (const name of DIMMED) colors[name] = multiply(colors[name], EVENING)
  colors.soft = multiply(colors.soft, SOFT)
  colors['accent-line'] = multiply(colors['accent-line'], EVENING)
  theme.evening = { ...theme, dusk: EVENING, colors }
  theme.evening.evening = dark.evening = theme.evening
  return theme
}

/** Красит страницу или её часть. */
export function applyTheme(
  { id, colors, dark, dusk, scheme = '' }: Theme,
  element: HTMLElement = document.documentElement,
): void {
  // Открыли приложение: сразу свои цвета, без перехода от чужих. Иначе ночью вспыхивает дневная страница.
  // С тропы на страницы выбранной схемы и обратно тоже: экран сменяется сразу, земля не должна догонять.
  const isAtOnce = !element.dataset['theme'] || element.dataset['scheme'] !== scheme
  if (isAtOnce) element.style.transition = 'none'
  for (const [name, color] of Object.entries(colors) as [string, string][])
    element.style.setProperty(`--${name}`, color)
  element.style.setProperty('--dusk', dusk ?? '#ffffff')
  element.style.colorScheme = dark ? 'dark' : 'light'
  element.dataset['theme'] = id
  element.dataset['scheme'] = scheme
  element.dataset['tone'] = dark ? 'dark' : 'light'
  // Ночью приглушаются ещё дерево, стол и доска. Салон и зал нарисованы тёмными, их не трогаем.
  element.toggleAttribute('data-night', dark && !!dusk)
  if (!isAtOnce) return
  getComputedStyle(element).getPropertyValue('--ground')
  element.style.transition = ''
}
