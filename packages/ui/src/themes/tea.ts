import { defineTheme } from './theme.ts'

export const tea = defineTheme({
  id: 'tea',
  name: 'Чайная',
  when: 'Утро',
  dark: false,
  colors: {
    sky: '#FCE3CF',
    ground: '#CFE2B7',
    ground2: '#BBD7A2',
    road: '#FBF3DC',
    road2: '#E9DDB9',
    cloth: '#2F4B9B',
    cloth2: '#243B7D',
    'cloth-ink': '#FFFFFF',
    accent: '#CF4319',
    'accent-2': '#AB3410',
    'accent-ink': '#FFFFFF',
    ink: '#1F2A4D',
    soft: '#445266',
    paper: '#FFFFFF',
    paper2: '#EEF6E6',
    line: '#D3E2C6',
  },
})
