// Сборники на жизнь и смерть: Чо Чикун и Sensei's Library. Ответы на каждый ход посчитал curriculum/cho.
import type { Point } from '@tropa/go'
import choProblems from './data/cho-problems.json' with { type: 'json' }
import senseisProblems from './data/senseis-problems.json' with { type: 'json' }

export type LifeBookId = 'cho' | 'senseis'

/** kill: чёрные убивают белых. live: чёрные спасают своих. Чёрные всегда ходят первыми. */
export type LifeGoal = 'kill' | 'live'
/**
 * Лучшее, чего можно добиться: 4 чисто, 3 изогнутая четвёрка в углу, 2 ко, где первую угрозу ищет соперник,
 * 1 ко, где её ищут чёрные.
 */
export type LifeWorth = 1 | 2 | 3 | 4
export interface LifeProblem {
  book: LifeBookId
  /** Номер в книге. */
  n: number
  /** Постоянный номер, если n может смениться: под ним хранится решённое. */
  key?: number
  goal: LifeGoal
  worth: LifeWorth
  /** swap: ключевой ход чёрных это и лучший ход белых. outside: ход снаружи. inside: ход внутрь. */
  hint: 'swap' | 'outside' | 'inside'
  black: Point[]
  white: Point[]
  /** Живут, но двух глаз не строят. */
  seki?: true
  /** Камни, о которых задача, если это не все камни цвета. Их отмечают на доске. */
  target?: readonly Point[]
  /** Страница, откуда взята позиция. */
  source?: string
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
  /** Мертва, потому что в углу выйдет изогнутая четвёрка: сама она ещё не стоит. */
  bent?: 1
  /** Глаза живой группы. */
  eyes?: Point[][]
}
/** Ответ на каждый ход. Ключ это пункты через пробел, else: все остальные. */
export type LifeTurn = Record<string, LifeAnswer>

const split = (points: string): Point[] => points.split(' ')
type Stored = Omit<LifeProblem, 'book' | 'black' | 'white' | 'target'> & {
  black: string
  white: string
  target?: string
}
const read = (book: LifeBookId, list: readonly unknown[]): readonly LifeProblem[] =>
  (list as readonly Stored[]).map(({ black, white, target, ...problem }) => ({
    ...{ book, ...problem, ...(target && { target: split(target) }) },
    ...{ black: split(black), white: split(white) },
  }))
export const lifeBooks: Readonly<Record<LifeBookId, readonly LifeProblem[]>> = {
  cho: read('cho', choProblems),
  senseis: read('senseis', senseisProblems),
}

/** Задача по имени из практики: cho:9. */
export function lifeByName(name: string): LifeProblem | undefined {
  const [book, n] = name.split(':')
  return lifeBooks[book as LifeBookId]?.find((problem) => problem.n === Number(n))
}

type Answers = ReadonlyMap<number, readonly LifeTurn[]>
const FILES = {
  cho: () => import('./data/cho-answers.json', { with: { type: 'json' } }),
  senseis: () => import('./data/senseis-answers.json', { with: { type: 'json' } }),
}
const loaded: Partial<Record<LifeBookId, Promise<Answers>>> = {}
/** Ответы загружаются, когда сели решать. */
export function loadLifeAnswers(book: LifeBookId): Promise<Answers> {
  const ready = (loaded[book] ??= FILES[book]().then(
    ({ default: list }) =>
      new Map((list as unknown as { n: number; turns: LifeTurn[] }[]).map((own) => [own.n, own.turns])),
  ))
  ready.catch(() => delete loaded[book])
  return ready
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
