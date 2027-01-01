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
  /** Главная кнопка, её толщина, текст на ней. */
  accent: string
  'accent-2': string
  'accent-ink': string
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
  /** Она же ночью. У ночной это она сама. */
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

interface ThemeSource extends Paints {
  dusk: string
  /** Небо ночью то же, что на рисунке места, поэтому считается, а не подбирается. */
  night: Omit<ThemeColors, 'sky'>
}
export function defineTheme({ dusk, night, ...day }: ThemeSource): Theme {
  const dark = { ...day, dark: true, dusk } as Theme
  dark.colors = { sky: multiply(day.colors.sky, dusk), ...night }
  dark.night = dark
  const theme = { ...day, dusk: null, night: dark } as Theme
  const colors = { ...day.colors }
  for (const name of DIMMED) colors[name] = multiply(colors[name], EVENING)
  colors.soft = multiply(colors.soft, SOFT)
  theme.evening = day.dark ? theme : { ...theme, dusk: EVENING, colors }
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
  // Салон и зал тёмные и днём. Ночью приглушаются ещё дерево, стол и доска.
  element.toggleAttribute('data-night', dark && !!dusk)
  if (!isAtOnce) return
  getComputedStyle(element).getPropertyValue('--ground')
  element.style.transition = ''
}
