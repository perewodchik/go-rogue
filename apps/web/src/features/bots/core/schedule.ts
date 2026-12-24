// Кто с кем и каким цветом.
import type { PersonId } from '@tropa/content'

export interface Pairing {
  black: PersonId
  white: PersonId
}
export type Pair = readonly [PersonId, PersonId]

export const everyPair = (ids: readonly PersonId[]): Pair[] =>
  ids.flatMap((one, i) => ids.slice(i + 1).map((two): Pair => [one, two]))

/**
 * Круг за кругом, чтобы счёт рос у всех пар ровно, даже если остановить на середине.
 * Чёрными садится тот, кто в этой паре играл ими реже. Поровну: в соседних парах начинают разные.
 */
export function schedule(pairs: readonly Pair[], each: number, played: readonly Pairing[] = []): Pairing[] {
  const plan: Pairing[] = []
  const lead = pairs.map(([one, two]) => timesBlack(played, one, two) - timesBlack(played, two, one))
  for (let round = 0; round < each; round++)
    pairs.forEach(([one, two], i) => {
      const first = lead[i] === 0 ? i % 2 === 0 : lead[i]! < 0
      lead[i]! += first ? 1 : -1
      plan.push(first ? { black: one, white: two } : { black: two, white: one })
    })
  return plan
}
const timesBlack = (played: readonly Pairing[], black: PersonId, white: PersonId): number =>
  played.filter((game) => game.black === black && game.white === white).length
