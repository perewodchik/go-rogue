import { defineTheme } from './theme.ts'

export const hall = defineTheme({
  id: 'hall',
  name: 'Верхний зал',
  when: 'Перед рассветом',
  dark: true,
  colors: {
    sky: '#1D1840',
    ground: '#2B4168',
    ground2: '#345078',
    road: '#B98A93',
    road2: '#8F6674',
    cloth: '#F2DCC4',
    cloth2: '#D3B08C',
    'cloth-ink': '#3A2233',
    accent: '#FF9F6B',
    'accent-2': '#D97845',
    'accent-ink': '#3A1A0C',
    ink: '#FFF6EE',
    soft: '#D0DBEF',
    paper: '#3A5480',
    paper2: '#314872',
    line: '#5F7BA8',
  },
})
