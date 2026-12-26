import { defineTheme } from './theme.ts'

export const hall = defineTheme({
  id: 'hall',
  name: 'Верхний зал',
  when: 'Перед рассветом',
  dark: true,
  colors: {
    sky: '#1D1840',
    ground: '#253A5C',
    ground2: '#2C4469',
    road: '#82687A',
    road2: '#614D61',
    cloth: '#5C3242',
    cloth2: '#41222F',
    'cloth-ink': '#FBE6D8',
    accent: '#E8976A',
    'accent-2': '#B2663F',
    'accent-ink': '#331508',
    ink: '#FAF0E8',
    soft: '#BFCCE3',
    paper: '#30476E',
    paper2: '#283D60',
    line: '#506A94',
  },
})
