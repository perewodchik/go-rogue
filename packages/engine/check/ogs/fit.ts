// Рейтинг OGS по всем партиям сразу. У ботов OGS он известен, у наших ищем такой,
// с которым счёт вероятнее всего.
export interface Known {
  rating: number
  /** Обычное отклонение, как его даёт OGS. */
  deviation: number
}
export interface Result {
  won: string
  lost: string
}
export interface Rated extends Known {
  id: string
  games: number
}

const POINTS = 400 / Math.LN10
/** Про нового игрока не знаем почти ничего. */
const STRANGER: Known = { rating: 900, deviation: 1000 }
const STEPS = 200
const LONGEST_STEP = 200

/** Формула самого OGS: 0 это 30 кю, 30 это первый дан. Рейтинга ниже ста там не бывает. */
export const rankOf = (rating: number): number => Math.log(Math.max(100, rating) / 525) * 23.15

export function fit(known: Readonly<Record<string, Known>>, results: readonly Result[]): Rated[] {
  const ids = [...new Set(results.flatMap(({ won, lost }) => [won, lost]))]
  const at = new Map(ids.map((id, i) => [id, i]))
  const before = ids.map((id) => known[id] ?? STRANGER)
  const games = results.map(({ won, lost }) => [at.get(won)!, at.get(lost)!] as const)
  const ratings = before.map(({ rating }) => rating)
  let spread: number[][] = []
  for (let step = 0; step < STEPS; step++) {
    const slope = before.map(({ rating, deviation }, i) => (rating - ratings[i]!) / deviation ** 2)
    const bend = before.map(({ deviation }, i) => before.map((_, j) => (i === j ? 1 / deviation ** 2 : 0)))
    for (const [won, lost] of games) {
      const expected = 1 / (1 + Math.exp((ratings[lost]! - ratings[won]!) / POINTS))
      const weight = (expected * (1 - expected)) / POINTS ** 2
      slope[won]! += (1 - expected) / POINTS
      slope[lost]! -= (1 - expected) / POINTS
      bend[won]![won]! += weight
      bend[lost]![lost]! += weight
      bend[won]![lost]! -= weight
      bend[lost]![won]! -= weight
    }
    spread = inverse(bend)
    const shift = spread.map((row) => row.reduce((sum, value, i) => sum + value * slope[i]!, 0))
    shift.forEach((by, i) => (ratings[i]! += Math.max(-LONGEST_STEP, Math.min(LONGEST_STEP, by))))
    if (shift.every((by) => Math.abs(by) < 1e-6)) break
  }
  return ids.map((id, i) => ({
    id,
    rating: ratings[i]!,
    deviation: Math.sqrt(spread[i]![i]!),
    games: games.filter((pair) => pair.includes(i)).length,
  }))
}

/** Обратная матрица по Гауссу. Наша всегда положительно определена, поэтому строки не переставляем. */
function inverse(matrix: readonly (readonly number[])[]): number[][] {
  const size = matrix.length
  const rows = matrix.map((row, i) => [...row, ...row.map((_, j) => (i === j ? 1 : 0))])
  for (let at = 0; at < size; at++) {
    const lead = rows[at]![at]!
    rows[at] = rows[at]!.map((value) => value / lead)
    for (let other = 0; other < size; other++) {
      const factor = rows[other]![at]!
      if (other !== at) rows[other] = rows[other]!.map((value, i) => value - factor * rows[at]![i]!)
    }
  }
  return rows.map((row) => row.slice(size))
}
