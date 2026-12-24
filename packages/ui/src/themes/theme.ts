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
export interface Theme {
  id: string
  /** Название и время дня: ключи словаря. */
  name: string
  when: string
  dark: boolean
  colors: ThemeColors
}

export const defineTheme = (theme: Theme): Theme => theme

/** Красит страницу или её часть. */
export function applyTheme(
  { id, colors, dark }: Theme,
  element: HTMLElement = document.documentElement,
): void {
  for (const [name, color] of Object.entries(colors) as [string, string][])
    element.style.setProperty(`--${name}`, color)
  element.style.colorScheme = dark ? 'dark' : 'light'
  element.dataset['theme'] = id
  element.dataset['tone'] = dark ? 'dark' : 'light'
}
