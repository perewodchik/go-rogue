import { defineTheme } from './theme.ts'

export const salon = defineTheme({
  id: 'salon',
  name: 'Салон',
  when: 'Ночь',
  dark: true,
  colors: {
    sky: '#1D1840',
    ground: '#212250',
    ground2: '#292B5D',
    road: '#5F5085',
    road2: '#463A67',
    cloth: '#5A2544',
    cloth2: '#3F1932',
    'cloth-ink': '#F6E3E6',
    accent: '#E3AE58',
    'accent-2': '#AC7C32',
    'accent-ink': '#33210A',
    ink: '#EFEAFA',
    soft: '#B9BBE0',
    paper: '#2F3065',
    paper2: '#272854',
    line: '#4A4C8A',
  },
})
