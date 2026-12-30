// Счёт встреч и проверка гипотезы «чем дальше по тропе, тем соперник сильнее».
import type { PersonId } from '@tropa/content'
import type { PlayedGame } from './ledger.ts'
import type { PlayerId } from './players.ts'

type Result = Pick<PlayedGame, 'black' | 'white' | 'winner'>
export interface Duel {
  /** Победы первого. */
  wins: number
  games: number
}
export const winnerOf = ({ black, white, winner }: Result): PlayerId => (winner === 'B' ? black : white)

export function duel(games: readonly Result[], one: PlayerId, two: PlayerId): Duel {
  const met = games.filter(
    ({ black, white }) => (black === one && white === two) || (black === two && white === one),
  )
  return { games: met.length, wins: met.filter((game) => winnerOf(game) === one).length }
}

/** Насколько вероятно взять столько побед или больше, если соперники равны. */
export function luck({ wins, games }: Duel): number {
  // В логарифмах: число сочетаний у длинных серий не помещается в обычное число.
  let share = -games * Math.LN2
  let sum = 0
  for (let k = 0; k <= games; k++) {
    if (k >= wins) sum += Math.exp(share)
    share += Math.log((games - k) / (k + 1))
  }
  return sum
}
/** Два с половиной процента с каждой стороны: обычная точность 95%. Меньше шести партий её не дадут. */
const CHANCE = 0.025
/** Если и столько партий не показали разницы, дело уже не в их числе. */
const MANY = 30

/** none: не играли, few: партий мало, close: партий много, а разницы не видно. */
export type Verdict = 'right' | 'wrong' | 'none' | 'few' | 'close'
export interface StepCheck extends Duel {
  /** Соседи по тропе: lower стоит раньше, победы считаем у upper. */
  lower: PersonId
  upper: PersonId
  verdict: Verdict
}
export function verdictOf({ wins, games }: Duel): Verdict {
  if (!games) return 'none'
  if (luck({ wins, games }) <= CHANCE) return 'right'
  if (luck({ wins: games - wins, games }) <= CHANCE) return 'wrong'
  return games < MANY ? 'few' : 'close'
}

export const checkOrder = (order: readonly PersonId[], games: readonly Result[]): StepCheck[] =>
  order.slice(1).map((upper, i) => {
    const lower = order[i]!
    const score = duel(games, upper, lower)
    return { lower, upper, ...score, verdict: verdictOf(score) }
  })
