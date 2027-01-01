// Фигура на табличке темы: поле 5×5, середина в «22». Это рисунок-узнавание, а не задача.
import type { Figure } from '@tropa/board'

export const FIGURES: Record<string, Figure> = {
  atari: { black: '12 21 32', white: '22' },
  edge: { black: '12 21 31 42', white: '22 32' },
  ladder: { black: '11 20 12 23 31', white: '21 22 32' },
  net: { black: '12 21 33', white: '22' },
  snap: { black: '22', white: '12 32 23 11 31' },
  link: { black: '12 32', white: '21 23', asked: '22' },
  forms: { black: '11 12 31 32', white: '' },
  reflex: { black: '12 22 31', white: '13 23' },
  eyes: { black: '01 11 21 31 41 02 22 42 03 13 23 33 43', white: '' },
  nakade: { black: '01 11 21 31 41 02 42 03 13 23 33 43', white: '22' },
  kill: { black: '01 13 33 42', white: '11 21 31 12 32', asked: '22' },
  corner: { black: '11 21 12', white: '31 22 13' },
  contact: { black: '22', white: '32' },
  split: { black: '21 22 23', white: '11 12 32 33' },
  ko: { black: '12 21 23', white: '22 31 42 33' },
  race: { black: '11 12 13', white: '21 22 23' },
  open9: { black: '22', white: '31' },
  think: { black: '11 13', white: '33', asked: '31' },
  invade: { black: '23', white: '01 11 31 41' },
  big: { black: '11 33', white: '31 13' },
  border: { black: '20 21 22 13 14', white: '30 31 32 23 24' },
  score: { black: '20 21 22 23 24', white: '30 31 32 33 34' },
  finish: { black: '10 11 21 23 13 14', white: '30 31 32 33 34', asked: '22' },
}
