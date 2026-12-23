import { defineTheme } from './theme.ts'

export const temple = defineTheme({
  id: 'temple',
  name: 'Храм',
  when: 'После дождя',
  dark: false,
  colors: {
    sky: '#D9EFE6',
    ground: '#8FCBA6',
    ground2: '#7DBE97',
    road: '#E3F1DC',
    road2: '#C5DDBE',
    cloth: '#17594A',
    cloth2: '#0F4438',
    'cloth-ink': '#FFFFFF',
    accent: '#F6B23C',
    'accent-2': '#CF8A14',
    'accent-ink': '#2B2205',
    ink: '#12382F',
    soft: '#254A3E',
    paper: '#FFFFFF',
    paper2: '#E6F4EA',
    line: '#C2DFCD',
  },
})
