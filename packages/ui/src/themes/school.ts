import { defineTheme } from './theme.ts'

export const school = defineTheme({
  id: 'school',
  name: 'Школа',
  when: 'Снег, сумерки',
  dark: false,
  colors: {
    sky: '#F5B8C4',
    ground: '#CFCBEF',
    ground2: '#BFBAE7',
    road: '#FAF8FF',
    road2: '#E0DBF5',
    cloth: '#4A3D94',
    cloth2: '#382D78',
    'cloth-ink': '#FFFFFF',
    accent: '#F08A4B',
    'accent-2': '#C4632A',
    'accent-ink': '#341403',
    ink: '#2B2358',
    soft: '#48417A',
    paper: '#FFFFFF',
    paper2: '#F1EFFB',
    line: '#D8D4F0',
  },
})
