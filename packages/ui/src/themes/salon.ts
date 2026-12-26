import { defineTheme } from './theme.ts'

export const salon = defineTheme({
  id: 'salon',
  name: 'Салон',
  when: 'Ночь',
  dark: true,
  colors: {
    sky: '#1D1840',
    ground: '#26265A',
    ground2: '#2F306B',
    road: '#7A6399',
    road2: '#5C4A7C',
    cloth: '#8E2F56',
    cloth2: '#6B2041',
    'cloth-ink': '#FFF1F4',
    accent: '#FFC65C',
    'accent-2': '#D69A2C',
    'accent-ink': '#33210A',
    ink: '#F7F2FF',
    soft: '#C6C8EC',
    paper: '#34356F',
    paper2: '#2B2C60',
    line: '#53559A',
  },
})
