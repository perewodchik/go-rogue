import { defineTheme } from './theme.ts'

export const market = defineTheme({
  id: 'market',
  name: 'Рынок',
  when: 'Полдень',
  dark: false,
  colors: {
    sky: '#BDE6F2',
    ground: '#DFA58A',
    ground2: '#D4957A',
    road: '#FBEEDD',
    road2: '#E3C3AA',
    cloth: '#16787A',
    cloth2: '#0E5F61',
    'cloth-ink': '#FFFFFF',
    accent: '#C22F4F',
    'accent-2': '#981F3A',
    'accent-ink': '#FFFFFF',
    ink: '#3F1726',
    soft: '#5B3128',
    paper: '#FFFFFF',
    paper2: '#FBEFE6',
    line: '#EED6C6',
  },
})
