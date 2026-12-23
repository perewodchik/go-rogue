import { defineTheme } from './theme.ts'

export const salon = defineTheme({
  id: 'salon',
  name: 'Салон',
  when: 'Ночь',
  dark: true,
  colors: {
    sky: '#1B1440',
    ground: '#33235A',
    ground2: '#3D2B69',
    road: '#6B54A3',
    road2: '#55418A',
    cloth: '#E58FA6',
    cloth2: '#C96F88',
    'cloth-ink': '#2A1137',
    accent: '#FFC65C',
    'accent-2': '#D69A2C',
    'accent-ink': '#33210A',
    ink: '#F8EFFF',
    soft: '#C9B8E4',
    paper: '#443174',
    paper2: '#3A2866',
    line: '#5D4892',
  },
})
