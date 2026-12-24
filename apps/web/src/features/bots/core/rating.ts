// Рейтинг Эло по всем партиям сразу: модель Брэдли—Терри, шаги Ньютона.
import type { PersonId } from '@tropa/content'
import type { BotGame } from './ledger.ts'

export interface Rating {
  id: PersonId
  /** 0 это средняя сила тех, кто играл. */
  elo: number
  /** Погрешность, 95%. */
  error: number
  games: number
}
type Result = Pick<BotGame, 'black' | 'white' | 'winner'>

const POINTS = 400 / Math.LN10
/** Слабый априор: каждый сыграл одну партию со средним соперником, полпобеды и полпоражения. */
const PRIOR = 1
const STEPS = 60
const LONGEST_STEP = 1

const chance = (difference: number) => 1 / (1 + Math.exp(-difference))

/** Кто не играл, того в ответе нет. Партии с теми, кого нет в списке, не считаются. */
export function rate(order: readonly PersonId[], results: readonly Result[]): Rating[] {
  const counted = results.filter(({ black, white }) => order.includes(black) && order.includes(white))
  const ids = order.filter((id) => counted.some(({ black, white }) => black === id || white === id))
  const games = counted.map(({ black, white, winner }) => {
    const pair = [ids.indexOf(black), ids.indexOf(white)] as const
    return winner === 'B' ? { won: pair[0], lost: pair[1] } : { won: pair[1], lost: pair[0] }
  })
  let power = ids.map(() => 0)
  for (let step = 0; step < STEPS; step++) {
    const { slope, bend } = slopes(power, games)
    const spread = inverse(bend)
    const shift = spread.map((row) => sum(row.map((value, i) => value * slope[i]!)))
    power = power.map((value, i) => value + Math.max(-LONGEST_STEP, Math.min(LONGEST_STEP, shift[i]!)))
    if (shift.every((value) => Math.abs(value) < 1e-6)) break
  }
  const spread = centered(inverse(slopes(power, games).bend))
  const middle = sum(power) / ids.length
  return ids.map((id, i) => ({
    id,
    elo: Math.round((power[i]! - middle) * POINTS),
    error: Math.round(1.96 * Math.sqrt(Math.max(0, spread[i]![i]!)) * POINTS),
    games: games.filter(({ won, lost }) => won === i || lost === i).length,
  }))
}

const sum = (values: readonly number[]) => values.reduce((total, value) => total + value, 0)

/** Куда сдвинуть силы, чтобы счёт стал вероятнее, и насколько резко он от них зависит. */
function slopes(power: readonly number[], games: readonly { won: number; lost: number }[]) {
  const slope = power.map((value) => PRIOR * (0.5 - chance(value)))
  const bend = power.map((value, i) =>
    power.map((_, j) => (i === j ? PRIOR * chance(value) * chance(-value) : 0)),
  )
  for (const { won, lost } of games) {
    const expected = chance(power[won]! - power[lost]!)
    const weight = expected * (1 - expected)
    slope[won]! += 1 - expected
    slope[lost]! -= 1 - expected
    bend[won]![won]! += weight
    bend[lost]![lost]! += weight
    bend[won]![lost]! -= weight
    bend[lost]![won]! -= weight
  }
  return { slope, bend }
}

/** Обратная матрица по Гауссу. Наша всегда положительно определена, поэтому строки не переставляем. */
function inverse(matrix: readonly (readonly number[])[]): number[][] {
  const size = matrix.length
  const rows = matrix.map((row, i) => [...row, ...row.map((_, j) => (i === j ? 1 : 0))])
  for (let at = 0; at < size; at++) {
    const lead = rows[at]![at]!
    rows[at] = rows[at]!.map((value) => value / lead)
    for (let other = 0; other < size; other++) {
      if (other === at) continue
      const factor = rows[other]![at]!
      rows[other] = rows[other]!.map((value, i) => value - factor * rows[at]![i]!)
    }
  }
  return rows.map((row) => row.slice(size))
}

/** Погрешность относительно среднего: общий сдвиг всех сил нас не интересует. */
function centered(spread: readonly (readonly number[])[]): number[][] {
  const size = spread.length
  const means = spread.map((row) => sum(row) / size)
  const middle = sum(means) / size
  return spread.map((row, i) => row.map((value, j) => value - means[i]! - means[j]! + middle))
}
