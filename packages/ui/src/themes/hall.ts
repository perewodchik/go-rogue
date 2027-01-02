import { defineTheme } from './theme.ts'

export const hall = defineTheme({
  id: 'hall',
  name: 'Верхний зал',
  when: 'Перед рассветом',
  dark: true,
  colors: {
    sky: '#212A46',
    ground: '#304259',
    ground2: '#394D67',
    road: '#967C7C',
    road2: '#705A5D',
    cloth: '#6B3E46',
    cloth2: '#4C2A30',
    'cloth-ink': '#FBE8DC',
    accent: '#B15F38',
    'accent-2': '#7D4023',
    'accent-line': '#E4A478',
    ink: '#F7F1EA',
    soft: '#C3CFDF',
    paper: '#3B516D',
    paper2: '#31455E',
    line: '#5C7392',
  },
})
