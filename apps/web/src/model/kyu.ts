// Сила игрока: сначала осторожно по пройденным урокам, а чем больше партий, тем больше по ним.
import { people, type PersonId, route, type TrailStep } from '@tropa/content'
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
const DOUBT = 6
/** По скольким партиям на доске о силе на ней уже можно говорить. */
const ENOUGH = 3
/** До стольких ровных партий сила всё ещё в основном по урокам. */
const FEW = 5

/** Сила соперника на такой доске. Неизвестна, если там её не мерили. */
export const rivalKyu = (who: PersonId, size: number): number | undefined => people[who]?.kyu?.[size]

/** Сильнее этого одни уроки и задачи не оценивают: прочитать про мойо ещё не значит его построить. */
const BY_LESSONS = 20
/** Сколько шагов дают первые две трети этого пути: сначала узнают больше всего. */
const PACE = 60
/** Экзамен силу не меняет: он проверяет то, что уже посчитано уроками. */
const isStudy = (step: TrailStep) => step.kind === 'lesson' || (step.kind === 'tasks' && !step.exam)

/** Осторожное начало: уроки и задачи с дороги. Дальше силу двигают только партии. */
function byLessons({ done }: Saved): number {
  const studied = route.filter((step) => isStudy(step) && done[step.id]).length
  return BY_LESSONS + (WEAKEST_KYU - BY_LESSONS) * Math.exp(-studied / PACE)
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

/** На чём держится оценка: ровных партий ещё нет, их мало или уже хватает. */
export function kyuGrounds(state: Saved): 'lessons' | 'few' | 'games' {
  const { length } = evenGames(state)
  return length === 0 ? 'lessons' : length < FEW ? 'few' : 'games'
}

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
