// Коврики курсов на странице «Знания»: цвет и фигура на доске.
import type { Figure } from '@tropa/board'

interface Look extends Figure {
  /** Цвет коврика. */
  cloth: string
  /** Светлый коврик: название тёмное. */
  isLight?: boolean
}
/** По имени курса. */
export const LOOKS: Record<string, Look> = {
  'first-moves': { cloth: '#236563', black: '11 43', white: '41 13' },
  joseki: { cloth: '#b04455', black: '11 31 13', white: '22 32 23 42' },
  where: {
    ...{ cloth: '#f7b23c', isLight: true },
    ...{ black: '11 42', white: '13 41', asked: '32' },
  },
  shapes: { cloth: '#4a3a6e', black: '11 21 31 41 12 42 13 23 33 43', white: '' },
  tesuji: { cloth: '#c05a34', black: '21 12 23 43', white: '22 32' },
  attack: { cloth: '#35558f', black: '11 41 13 43', white: '22 32' },
  endgame: {
    ...{ cloth: '#8cc4d6', isLight: true },
    ...{ black: '20 21 22 13 14', white: '30 31 32 23 24' },
  },
}
