// Сила игрока: сначала по пройденным урокам, а чем больше партий, тем больше по ним.
import { districts, type DuelStop, people, type PersonId } from '@tropa/content'
import type { Saved, SavedGame } from './saved/types.ts'

/** Кю новичка: слабее в го не считают. */
export const WEAKEST_KYU = 30
const STRONGEST = 1
const FRESH = 20
/** Короче этого партия ничего не говорит о силе: сдались сразу или играли до первого снятия. */
const SHORTEST = 20
/** Насколько лишний кю меняет исход партии. Измерено вместе с силой соперников: 06-strength.md. */
const PER_KYU = 0.25
/** Насколько может ошибаться оценка по урокам, в кю. */
const DOUBT = 4
/** По скольким партиям на доске о силе на ней уже можно говорить. */
const ENOUGH = 3

/** Сила соперника на такой доске. Неизвестна, если там её не мерили. */
export const rivalKyu = (who: PersonId, size: number): number | undefined => people[who]?.kyu?.[size]

/** Кто прошёл главу, обыграл её хозяина: на кю сильнее него. Внутри главы сила растёт с каждым уроком. */
function byLessons({ done }: Saved): number {
  let kyu = WEAKEST_KYU
  let start = WEAKEST_KYU
  for (const { steps } of districts) {
    const boss = steps.find((step): step is DuelStop => step.kind === 'duel' && Boolean(step.boss))
    const strength = boss && rivalKyu(boss.rival, boss.size ?? 9)
    if (!strength) continue
    const lessons = steps.filter((step) => step.kind === 'lesson')
    const end = Math.min(start, strength - 1)
    kyu -= ((start - end) * lessons.filter(({ id }) => done[id]).length) / lessons.length
    start = end
  }
  return kyu
}

interface EvenGame {
  size: number
  rival: number
  won: boolean
}
/** Последние партии с измеренными соперниками: ровные, без форы и не с готовой позиции. */
function evenGames({ games }: Saved): EvenGame[] {
  return games.flatMap(({ kind, foe, won, rec, n }: SavedGame) => {
    const rival = kind === 'bot' ? rivalKyu(foe as PersonId, n) : undefined
    const isEven = rec && !rec.setup?.b?.length && !rec.setup?.w?.length && rec.log.length >= SHORTEST
    return rival && isEven && typeof won === 'boolean' ? [{ size: n, rival, won }] : []
  })
}

/** Ищет силу, при которой и уроки, и исходы партий вероятнее всего. */
function likeliest(start: number, games: EvenGame[]): number {
  let best = Math.round(start)
  let bestValue = -Infinity
  for (let kyu = WEAKEST_KYU; kyu >= STRONGEST; kyu--) {
    const value = games
      .slice(0, FRESH)
      .reduce(
        (sum, { rival, won }) => sum - Math.log1p(Math.exp((won ? -1 : 1) * (rival - kyu) * PER_KYU)),
        -((kyu - start) ** 2) / (2 * DOUBT ** 2),
      )
    if (value > bestValue) [best, bestValue] = [kyu, value]
  }
  return best
}

export const kyuOf = (state: Saved): number => likeliest(byLessons(state), evenGames(state))

/** То же по доскам, где партий уже хватает: на большой доске играют не так, как на маленькой. */
export function kyuByBoard(state: Saved): { size: number; kyu: number }[] {
  const games = evenGames(state)
  const start = byLessons(state)
  const sizes = [...new Set(games.map(({ size }) => size))].sort((a, b) => a - b)
  return sizes
    .map((size) => games.filter((game) => game.size === size))
    .filter((own) => own.length >= ENOUGH)
    .map((own) => ({ size: own[0]!.size, kyu: likeliest(start, own) }))
}
