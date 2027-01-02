// Одна задача собрания: чья группа в бою, чего добиваются и сходится ли ответ. Зовёт её life.ts.
//
// Берём задачу, только если всё сразу:
// — ход чёрных решает: пропустят его, и выйдет хуже;
// — ответ Sensei's Library среди верных ходов перебора, и верных ходов не больше трёх;
// — глубже и в области пошире верные ходы те же.
import { coordsOf, type Point, pointAt } from '../../packages/go/src/index.ts'
import type { Goal } from '../cho/judge.ts'
import { search } from '../cho/search.ts'
import { pack, type Packed, type Tune } from '../cho/solve.ts'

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
export type Outcome = { found: Found } | { id: string; why: string; isFinal?: boolean }

const split = (points: string) => points.split(' ').filter(Boolean)
const LAST = 18
/** Ниже этой строки перебор доску не видит. */
const LOWEST = 11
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

/** note: куда записать, что уже выяснили, на случай если время выйдет. */
export function attempt(problem: Collected, note?: (text: string) => void): Outcome {
  const { id, stage } = problem
  const placed = place(problem)
  if (!placed) return { id, why: 'не помещается' }
  // В задачах на захват ловят и один камень.
  const isLife = /^(жизнь|классика)/.test(problem.topic)
  const found = search({ setup: placed, firsts: placed.firsts, ...(!isLife && { smallest: 1 }), ...(note && { note }) })
  if (typeof found === 'string') return { id, why: found, isFinal: !found.includes('трудно') }
  const { goal, good, built } = found
  const [black, white] = [placed.black.join(' '), placed.white.join(' ')]
  const tune = { stones: goal === 'kill' ? white : black, ...found.tune }
  return { found: { id, stage, goal, black, white, tune, good, answer: pack(built) } }
}
