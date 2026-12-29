// Сборник растёт сотнями, как в книге: сотня это одна таблица, на месте недостающих задач пустые номера.
import { type LifeProblem, lifeProblems } from '@tropa/content'
import { markRead, type Saved } from '../../model/index.ts'

const SIZE = 100
const LAST = lifeProblems.at(-1)!.n
const setNo = (n: number) => Math.ceil(n / SIZE)
/** Сотня задач подряд. */
export type LifeSet = readonly LifeProblem[]
export const sets: readonly LifeSet[] = Array.from({ length: setNo(LAST) }, (_, i) =>
  lifeProblems.filter(({ n }) => setNo(n) === i + 1),
)
/** Все номера сотни, как в книге. Без problem: задачи пока нет, на её месте заглушка. */
export function slotsOf(set: LifeSet): { n: number; problem?: LifeProblem }[] {
  const first = (setNo(set[0]!.n) - 1) * SIZE + 1
  return Array.from({ length: Math.min(SIZE, LAST - first + 1) }, (_, i) => {
    const n = first + i
    return { n, problem: set.find((own) => own.n === n) }
  })
}
export const setOf = (n: number): LifeSet =>
  sets.find((set) => set.some((problem) => problem.n === n)) ?? sets[0]!
/** Первый и последний номер сотни. */
export const rangeOf = (set: LifeSet) => ({ a: slotsOf(set)[0]!.n, b: slotsOf(set).at(-1)!.n })
export const findLife = (n: number): LifeProblem =>
  lifeProblems.find((problem) => problem.n === n) ?? lifeProblems[0]!

// Решённое лежит там же, где прочитанные страницы: так его сливает и отправляет общий прогресс.
const keyOf = (n: number) => `life/${n}`
export const isSolved = ({ read }: Saved, { n }: LifeProblem): boolean => !!read[keyOf(n)]
export const markSolved = (n: number): void => markRead(keyOf(n))
export const solvedIn = (state: Saved, problems: readonly LifeProblem[]): number =>
  problems.filter((problem) => isSolved(state, problem)).length

/** Соседние по книге, заглушки пропущены. null: дальше некуда. */
export const neighborsOf = (n: number) => ({
  before: lifeProblems.findLast((problem) => problem.n < n)?.n ?? null,
  after: lifeProblems.find((problem) => problem.n > n)?.n ?? null,
})
/** Следующая по порядку, после последней снова первая. */
export const lifeAfter = (n: number): LifeProblem =>
  lifeProblems.find((problem) => problem.n > n) ?? lifeProblems[0]!

/** Что решать дальше: сначала нерешённое после этой задачи, потом пропущенное до неё. null: решено всё. */
export function nextLife(state: Saved, after = 0): LifeProblem | null {
  const left = lifeProblems.filter((problem) => !isSolved(state, problem))
  return left.find(({ n }) => n > after) ?? left[0] ?? null
}
