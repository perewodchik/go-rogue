// Партия с живым человеком для записи путей: с кем началась, что ответил соперник и доиграли ли.
import type { Color, Move } from '@tropa/go'
import { note } from '../platform/index.ts'

interface PeopleGame {
  kind: 'friend' | 'ogs' | 'fox'
  /** Имя соперника. */
  who: string
  size: number
  me: Color
  komi: number
  handicap: number
  moves: readonly Move[]
  isOver: boolean
}

/** Зовём с каждой новостью о партии. Свои камни записывает стол, здесь только пас. */
export function gameTeller(signal: AbortSignal): (game: PeopleGame) => void {
  let known: PeopleGame | null = null
  signal.addEventListener('abort', () => {
    if (known && !known.isOver) note('leave', { who: known.who, count: known.moves.length })
  })
  return (game) => {
    const { moves, isOver, me, ...terms } = game
    const was = known
    // Законченную партию открыли посмотреть.
    if (!was && isOver) return
    known = game
    if (!was) return note('match', { ...terms, me, moves: moves.length })
    if (moves.length < was.moves.length) note('undo', { count: was.moves.length - moves.length })
    for (const { color, point } of moves.slice(was.moves.length)) {
      if (color !== me) note('reply', { point, color })
      else if (!point) note('pass')
    }
  }
}
