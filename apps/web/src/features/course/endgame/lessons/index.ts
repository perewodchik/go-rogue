// Шесть занятий курса «Конец партии» по порядку. Седьмое, вперемешку, берёт задания отсюда.
import type { EndgameLesson } from '../lesson.ts'
import { EDGE_TRICKS } from './edge-tricks.ts'
import { ENDGAME_ORDER } from './endgame-order.ts'
import { LAST_MOVES } from './last-moves.ts'
import { MOVE_PRICE } from './move-price.ts'
import { SENTE_GOTE } from './sente-gote.ts'
import { STILL_OPEN } from './still-open.ts'

export const ENDGAME: readonly EndgameLesson[] = [
  STILL_OPEN,
  MOVE_PRICE,
  SENTE_GOTE,
  EDGE_TRICKS,
  ENDGAME_ORDER,
  LAST_MOVES,
]
