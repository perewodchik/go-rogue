import { defineTheme } from './theme.ts'

export const port = defineTheme({
  id: 'port',
  name: 'Порт',
  when: 'Закат',
  dark: false,
  colors: {
    sky: '#FFD3B0',
    ground: '#9BD0E4',
    ground2: '#84C3DB',
    road: '#F3EBDD',
    road2: '#DCCFB8',
    cloth: '#124B74',
    cloth2: '#0C3858',
    'cloth-ink': '#FFFFFF',
    accent: '#FF6F4E',
    'accent-2': '#D24A2B',
    'accent-ink': '#3A0F04',
    ink: '#0F3350',
    soft: '#294C66',
    paper: '#FFFFFF',
    paper2: '#E7F4F9',
    line: '#C3DFEA',
  },
})
