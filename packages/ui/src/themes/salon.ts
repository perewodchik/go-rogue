import { defineTheme } from './theme.ts'

export const salon = defineTheme({
  id: 'salon',
  name: 'Салон',
  when: 'Ночь',
  dark: true,
  colors: {
    sky: '#1D203B',
    ground: '#272D47',
    ground2: '#303756',
    road: '#6B607C',
    road2: '#4C445D',
    cloth: '#6C374D',
    cloth2: '#4B2435',
    'cloth-ink': '#F8E7E8',
    accent: '#9A6B22',
    'accent-2': '#6E4A14',
    'accent-line': '#DDB372',
    ink: '#EEEDF6',
    soft: '#BFC2DA',
    paper: '#383F5F',
    paper2: '#2D334F',
    line: '#575D84',
  },
})
