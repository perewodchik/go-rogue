// Сборник Чо Чикуна «Жизнь и смерть»: первые двести задач. Позиции из книги, ответы посчитал curriculum/cho.
import type { Point } from '@tropa/go'
import problems from './data/cho-problems.json' with { type: 'json' }

/** kill: чёрные убивают белых. live: чёрные спасают своих. Чёрные всегда ходят первыми. */
export type LifeGoal = 'kill' | 'live'
/**
 * Лучшее, чего можно добиться: 4 чисто, 3 изогнутая четвёрка в углу, 2 ко, где первую угрозу ищет соперник,
 * 1 ко, где её ищут чёрные.
 */
export type LifeWorth = 1 | 2 | 3 | 4
export interface LifeProblem {
  /** Номер в книге. */
  n: number
  goal: LifeGoal
  worth: LifeWorth
  /** swap: ключевой ход чёрных это и лучший ход белых. outside: ход снаружи. inside: ход внутрь. */
  hint: 'swap' | 'outside' | 'inside'
  black: Point[]
  white: Point[]
  /** Живут, но двух глаз не строят. */
  seki?: true
}

export interface LifeAnswer {
  /** Лучший исход ещё на месте. */
  good?: 1
  /** Ответ белых. Нет: отвечать незачем. */
  reply?: Point
  /** Номер следующего положения. */
  next?: number
  /** done: решено. ko: дошло до ко. lost: уже не выйдет. */
  end?: 'done' | 'ko' | 'lost'
  /** Глаза живой группы. */
  eyes?: Point[][]
}
/** Ответ на каждый ход. Ключ это пункты через пробел, else: все остальные. */
export type LifeTurn = Record<string, LifeAnswer>

const split = (points: string): Point[] => points.split(' ')
export const lifeProblems: readonly LifeProblem[] = problems.map(
  ({ black, white, ...problem }) => ({ ...problem, black: split(black), white: split(white) }) as LifeProblem,
)

type Answers = ReadonlyMap<number, readonly LifeTurn[]>
let loaded: Promise<Answers> | undefined
/** Ответы загружаются, когда сели решать. */
export function loadLifeAnswers(): Promise<Answers> {
  loaded ??= import('./data/cho-answers.json', { with: { type: 'json' } }).then(
    ({ default: list }) =>
      new Map((list as unknown as { n: number; turns: LifeTurn[] }[]).map((own) => [own.n, own.turns])),
  )
  loaded.catch(() => (loaded = undefined))
  return loaded
}

export function lifeAnswer(turn: LifeTurn, point: Point): LifeAnswer {
  const key = Object.keys(turn).find((points) => split(points).includes(point))
  return (
    key === undefined
      ? Object.entries(turn).find(([points]) => split(points).includes('else'))![1]
      : turn[key]
  )!
}
/** Верные ходы положения. */
export const lifeMoves = (turn: LifeTurn): Point[] =>
  Object.entries(turn).flatMap(([points, { good }]) => (good ? split(points) : []))
