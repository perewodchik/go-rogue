import { defineTheme, type Theme } from './theme.ts'

/**
 * Одна схема на все главы, её выбирают в мастерской. Сланец ни тёплый, ни холодный и не спорит
 * ни с одним пейзажем, киноварь это цвет печати, ворот и поезда.
 */
export const neutral = defineTheme({
  id: 'neutral',
  name: 'Общая',
  when: 'Меню и кнопки одни на все главы',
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

/** Пейзаж района, а меню, кнопки, карточки и буквы общие. */
export function withNeutral(theme: Theme): Theme {
  const { sky, ground, ground2, road, road2 } = theme.colors
  const common = theme.dark ? neutral.night : theme.dusk ? neutral.evening : neutral
  return { ...theme, colors: { ...common.colors, sky, ground, ground2, road, road2 } }
}
