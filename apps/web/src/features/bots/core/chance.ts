// Кого бот обыгрывает. Где играли, говорит счёт, где нет, ожидание по рейтингу OGS.
import type { PersonId } from '@tropa/content'
import type { Measured, Rival, Strength } from './measured.ts'
import { anchorIds, ANCHORS } from './players.ts'
import { duel } from './score.ts'

interface Rated {
  rank: number
  /** Обычное отклонение в очках рейтинга. */
  deviation: number
}
/** Обратно к формуле OGS: ранг 0 это рейтинг 525. */
const ratingOf = (rank: number) => 525 * Math.exp(rank / 23.15)
const Q = Math.LN10 / 400

/** Ожидаемая доля побед по Глико, как на OGS: чем меньше знаем о силе, тем ближе к половине. */
export function chance(one: Rated, two: Rated): number {
  const spread = one.deviation ** 2 + two.deviation ** 2
  const trust = 1 / Math.sqrt(1 + (3 * Q ** 2 * spread) / Math.PI ** 2)
  return 1 / (1 + Math.exp(-trust * Q * (ratingOf(one.rank) - ratingOf(two.rank))))
}
const ratedOf = ({ rank, low, high }: Strength): Rated => ({
  rank,
  deviation: (ratingOf(high) - ratingOf(low)) / 3.92,
})

/** Меньше партий о паре почти ничего не говорят. */
const ENOUGH = 6
/** От этой доли побед пишем, что бот обыгрывает. С другой стороны так же. */
const CLEAR = 0.6

export type Outcome = 'wins' | 'even' | 'loses'
export interface Matchup {
  ogs: number
  name: string
  rank: number
  share: number
  outcome: Outcome
  /** Нет: не играли или играли мало, доля посчитана по рейтингу. */
  played?: { wins: number; games: number }
}

/** Все боты OGS на этой доске, сильные первыми. Пусто, если нашего бота не мерили. */
export function matchups(one: PersonId, { games, anchors, rivals, strengths }: Measured): Matchup[] {
  const strength = strengths[one]
  if (!strength) return []
  const own = ratedOf(strength)
  const expect = ({ ogs, name, rank, deviation }: Rival) => ({
    ogs,
    name,
    rank,
    share: chance(own, { rank, deviation }),
  })
  const met = anchorIds.map((id) => {
    const played = duel(games, one, id)
    const pair = expect({ ...anchors[id], name: ANCHORS[id].name })
    return played.games < ENOUGH ? pair : { ...pair, share: played.wins / played.games, played }
  })
  return [...met, ...rivals.map(expect)]
    .map((pair) => ({ ...pair, outcome: outcomeOf(pair.share) }))
    .toSorted((a, b) => b.rank - a.rank)
}
const outcomeOf = (share: number): Outcome =>
  share >= CLEAR ? 'wins' : share <= 1 - CLEAR ? 'loses' : 'even'
