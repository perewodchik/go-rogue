// Сила игрока: сначала по пройденным урокам, а чем больше партий, тем больше по ним.
import { people, type PersonId, route } from '@tropa/content'
import type { Saved, SavedGame } from './saved/types.ts'

const FRESH = 20
/** Короче этого партия ничего не говорит о силе: сдались сразу или играли до первого снятия. */
const SHORTEST = 20
/** Один кю это около 75 очков Эло: так отстоят друг от друга Горо, Тома и Фуми. */
const PER_KYU = (75 * Math.LN10) / 400
/** Насколько может ошибаться оценка по урокам, в кю. */
const DOUBT = 2.5

function byLessons(state: Saved): number {
  const done = route.filter((step) => step.kind === 'lesson' && state.done[step.id]).length
  return Math.max(18, 30 - Math.round((done * 12) / 46))
}

/** Сила соперника, если партия ровная: без форы и не с готовой позиции. */
function foeKyu({ kind, foe, won, rec }: SavedGame): number | null {
  const kyu = kind === 'bot' ? people[foe as PersonId]?.kyu : 0
  const isEven = rec && !rec.setup?.b?.length && !rec.setup?.w?.length && rec.log.length >= SHORTEST
  return kyu && isEven && typeof won === 'boolean' ? kyu : null
}

/** Ищет силу, при которой и уроки, и исходы партий вероятнее всего. */
export function kyuOf(state: Saved): number {
  const start = byLessons(state)
  const games = state.games
    .flatMap((game) => {
      const kyu = foeKyu(game)
      return kyu === null ? [] : [{ kyu, sign: game.won ? 1 : -1 }]
    })
    .slice(0, FRESH)
  let best = start
  let bestValue = -Infinity
  for (let kyu = 30; kyu >= 10; kyu--) {
    const value = games.reduce(
      (sum, game) => sum - Math.log1p(Math.exp(-game.sign * (game.kyu - kyu) * PER_KYU)),
      -((kyu - start) ** 2) / (2 * DOUBT ** 2),
    )
    if (value > bestValue) [best, bestValue] = [kyu, value]
  }
  return best
}
