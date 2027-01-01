// Одна задача собрания: чья группа в бою, чего добиваются и сходится ли ответ. Зовёт её life.ts.
//
// Берём задачу, только если всё сразу:
// — ход чёрных решает: пропустят его, и выйдет хуже;
// — ответ Sensei's Library среди верных ходов перебора, и верных ходов не больше трёх;
// — глубже и в области пошире верные ходы те же.
import { coordsOf, type Point, pointAt } from '../../packages/go/src/index.ts'
import { goodInWide, type Guess, guesses, isPlausible, REACH } from '../cho/guess.ts'
import type { Goal } from '../cho/judge.ts'
import { type Built, pack, type Packed, solve, type Tune } from '../cho/solve.ts'

export interface Collected {
  id: string
  topic: string
  stage: number
  toMove: 'B' | 'W'
  black: string
  white: string
  task: string
  answers: { moves: string }[]
}
export interface Placed {
  black: Point[]
  white: Point[]
  /** Первые ходы из ответа: сначала главный. */
  firsts: Point[]
}
export interface Found {
  id: string
  stage: number
  goal: Goal
  black: string
  white: string
  tune: Tune
  /** Верные первые ходы. */
  good: Point[]
  answer: Packed
}
export type Outcome = { found: Found } | { id: string; why: string }

const split = (points: string) => points.split(' ').filter(Boolean)
const LAST = 18
/** Ниже этой строки перебор доску не видит. */
const LOWEST = 11
const MOST_GOOD = 3
/** Полуходов. На 23 чистая смерть нередко выглядела как ко. */
const DEEP = 41
/** Ход чёрных, бой сверху слева: так лежит весь сборник. */
export function place({ black, white, toMove, answers }: Collected): Placed | null {
  const [own, foe] = toMove === 'B' ? [split(black), split(white)] : [split(white), split(black)]
  const stones = [...own, ...foe].map(coordsOf)
  const middle = (axis: 0 | 1) => stones.reduce((sum, at) => sum + at[axis], 0) / stones.length
  const [isRight, isLow] = [middle(0) > LAST / 2, middle(1) > LAST / 2]
  const upright = (point: Point): [number, number] => {
    const [x, y] = coordsOf(point)
    return [isRight ? LAST - x : x, isLow ? LAST - y : y]
  }
  const isTall = [...own, ...foe].some((point) => upright(point)[1] > LOWEST)
  const move = (point: Point) => {
    const [x, y] = upright(point)
    return isTall ? pointAt(y, x) : pointAt(x, y)
  }
  const placed = { black: own.map(move).sort(), white: foe.map(move).sort() }
  if ([...placed.black, ...placed.white].some((point) => coordsOf(point)[1] > LOWEST)) return null
  const firsts = answers.flatMap(({ moves }) => {
    const point = split(moves)[0]!.slice(1)
    return point ? [move(point)] : []
  })
  return { ...placed, firsts: [...new Set(firsts)] }
}

const goodOf = ({ turns }: Built) =>
  Object.keys(turns[0]!.moves).filter((move) => turns[0]!.moves[move]!.good)

function check(id: string, stage: number, placed: Placed, guess: Guess): Found {
  const { goal, stones } = guess
  const source = { n: 0, goal, black: placed.black.join(' '), white: placed.white.join(' ') }
  const tune: Tune = { stones: stones.join(' '), ...REACH, deep: DEEP }
  const built = solve({ ...source, tune })
  const good = goodOf(built)
  if (good.length > MOST_GOOD || good.includes('else')) throw new Error('верных ходов много')
  if (!placed.firsts.some((point) => good.includes(point))) throw new Error('ответ другой')
  if (goodInWide(guess, placed, built.worth, DEEP) !== good.sort().join()) throw new Error('неустойчиво')
  const { black, white } = source
  return { id, stage, goal, black, white, tune, good, answer: pack(built) }
}

export function attempt(problem: Collected): Outcome {
  const { id, stage } = problem
  const placed = place(problem)
  if (!placed) return { id, why: 'не помещается' }
  const reasons: string[] = []
  // В задачах на захват ловят и один камень.
  const smallest = problem.topic.startsWith('жизнь') ? undefined : 1
  for (const guess of guesses(placed, placed.firsts, smallest)) {
    const name = `${guess.goal} ${guess.stones.length}`
    if (!isPlausible(guess, placed, placed.firsts)) {
      reasons.push(`${name}: не похоже`)
      continue
    }
    try {
      return { found: check(id, stage, placed, guess) }
    } catch (error) {
      reasons.push(`${name}: ${(error as Error).message}`)
    }
  }
  return { id, why: reasons.join('; ') || 'никто не окружён' }
}
