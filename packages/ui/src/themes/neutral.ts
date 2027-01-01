import { defineTheme, type Theme } from './theme.ts'

/**
 * Одна схема на все главы, её выбирают в мастерской. Сланец ни тёплый, ни холодный и не спорит
 * ни с одним пейзажем, киноварь это цвет печати, ворот и поезда.
 */
export const neutral = defineTheme({
  id: 'neutral',
  name: 'Сланец',
  when: 'Спокойные цвета без района',
  dark: false,
  dusk: '#626B8C',
  colors: {
    sky: '#F6F3EC',
    ground: '#EBE8E1',
    ground2: '#DDD9CF',
    road: '#FAF8F3',
    road2: '#E0DBCF',
    cloth: '#3D475E',
    cloth2: '#2A3246',
    'cloth-ink': '#FFFFFF',
    accent: '#C2533A',
    'accent-2': '#8F3A26',
    'accent-ink': '#FFFFFF',
    ink: '#262B3A',
    soft: '#4B5162',
    paper: '#FEFDFA',
    paper2: '#F2F0EB',
    line: '#DEDBD3',
  },
  night: {
    ground: '#1E222D',
    ground2: '#282D3A',
    road: '#4C5162',
    road2: '#3A3F4E',
    cloth: '#4E5A76',
    cloth2: '#38425A',
    'cloth-ink': '#FFFFFF',
    accent: '#C2533A',
    'accent-2': '#8F3A26',
    'accent-ink': '#FFFFFF',
    ink: '#F1F0EE',
    soft: '#C2C6D1',
    paper: '#333A4B',
    paper2: '#2A303F',
    line: '#525B70',
  },
})

/** Пейзаж района, а меню, кнопки, карточки и буквы той схемы, которую выбрал человек. */
export function withScheme(theme: Theme, scheme: Theme): Theme {
  const { sky, ground, ground2, road, road2 } = theme.colors
  const own = theme.dark ? scheme.night : theme.dusk ? scheme.evening : scheme
  // Серый текст подобран к своей земле, на чужой ему чуть не хватает контраста.
  const soft = nearer(own.colors.soft, own.colors.ink)
  return { ...theme, scheme: scheme.id, colors: { ...own.colors, soft, sky, ground, ground2, road, road2 } }
}

/** Цвет #rrggbb, сдвинутый на одну восьмую к другому. */
function nearer(color: string, to: string): string {
  const parts = [1, 3, 5].map((at) => {
    const [from, end] = [color, to].map((hex) => parseInt(hex.slice(at, at + 2), 16)) as [number, number]
    return Math.round(from + (end - from) / 8)
  })
  return `#${parts.map((part) => part.toString(16).padStart(2, '0')).join('')}`
}
