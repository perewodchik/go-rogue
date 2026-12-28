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
}

interface ThemeSource extends Paints {
  dusk: string
  /** Небо ночью то же, что на рисунке места, поэтому считается, а не подбирается. */
  night: Omit<ThemeColors, 'sky'>
}
export function defineTheme({ dusk, night, ...day }: ThemeSource): Theme {
  const dark = { ...day, dark: true, dusk } as Theme
  dark.colors = { sky: multiply(day.colors.sky, dusk), ...night }
  dark.night = dark
  return { ...day, dusk: null, night: dark }
}

/** Красит страницу или её часть. */
export function applyTheme(
  { id, colors, dark, dusk }: Theme,
  element: HTMLElement = document.documentElement,
): void {
  // Открыли приложение: сразу свои цвета, без перехода от чужих. Иначе ночью вспыхивает дневная страница.
  const isFirst = !element.dataset['theme']
  if (isFirst) element.style.transition = 'none'
  for (const [name, color] of Object.entries(colors) as [string, string][])
    element.style.setProperty(`--${name}`, color)
  element.style.setProperty('--dusk', dusk ?? '#ffffff')
  element.style.colorScheme = dark ? 'dark' : 'light'
  element.dataset['theme'] = id
  element.dataset['tone'] = dark ? 'dark' : 'light'
  // Салон и зал тёмные и днём. Ночью приглушаются ещё и рисунки.
  element.toggleAttribute('data-night', !!dusk)
  if (!isFirst) return
  getComputedStyle(element).getPropertyValue('--ground')
  element.style.transition = ''
}
