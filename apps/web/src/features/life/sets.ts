// Сборник поделён на серии по двенадцать: конец всегда виден, а в 3, 4 и 6 колонок они ложатся без хвоста.
import { type LifeProblem, lifeProblems } from '@tropa/content'
import { markRead, type Saved } from '../../model/index.ts'

const SIZE = 12
const LAST = lifeProblems.at(-1)!.n
const setNo = (n: number) => Math.ceil(n / SIZE)
/** Серия задач подряд. */
export type LifeSet = readonly LifeProblem[]
export const sets: readonly LifeSet[] = Array.from({ length: setNo(LAST) }, (_, i) =>
  lifeProblems.filter(({ n }) => setNo(n) === i + 1),
)
/** Все номера серии, как в книге. Без problem: задачи пока нет, на её месте заглушка. */
export function slotsOf(set: LifeSet): { n: number; problem?: LifeProblem }[] {
  const first = (setNo(set[0]!.n) - 1) * SIZE + 1
  return Array.from({ length: Math.min(SIZE, LAST - first + 1) }, (_, i) => {
    const n = first + i
    return { n, problem: set.find((own) => own.n === n) }
  })
}
export const setOf = (n: number): LifeSet =>
  sets.find((set) => set.some((problem) => problem.n === n)) ?? sets[0]!
/** Первый и последний номер серии. */
export const rangeOf = (set: LifeSet) => ({ a: slotsOf(set)[0]!.n, b: slotsOf(set).at(-1)!.n })
export const lifeCount = lifeProblems.length
export const findLife = (n: number): LifeProblem =>
  lifeProblems.find((problem) => problem.n === n) ?? lifeProblems[0]!

/** clean: решили сами, пусть и не с первой попытки. fixed: посмотрели готовое решение. */
export type LifeMark = 'clean' | 'fixed' | null

// Решённое лежит там же, где прочитанные страницы: так его сливает и отправляет общий прогресс.
const keyOf = (n: number, mark: 'clean' | 'fixed') => `life/${n}${mark === 'clean' ? '/clean' : ''}`
export const markOf = ({ read }: Saved, { n }: LifeProblem): LifeMark =>
  read[keyOf(n, 'clean')] ? 'clean' : read[keyOf(n, 'fixed')] ? 'fixed' : null
export function markSolved(n: number, isClean: boolean): void {
  markRead(keyOf(n, 'fixed'))
  if (isClean) markRead(keyOf(n, 'clean'))
}

export const solvedIn = (state: Saved, problems: readonly LifeProblem[]): number =>
  problems.filter((problem) => markOf(state, problem)).length
export const fixedIn = (state: Saved, problems: readonly LifeProblem[]): LifeProblem[] =>
  problems.filter((problem) => markOf(state, problem) === 'fixed')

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
  const left = lifeProblems.filter((problem) => !markOf(state, problem))
  return left.find(({ n }) => n > after) ?? left[0] ?? null
}
