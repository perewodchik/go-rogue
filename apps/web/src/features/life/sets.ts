// Сборники задач: какие номера есть, что решено и что дальше.
import { type LifeBookId, lifeBooks, type LifeProblem } from '@tropa/content'
import { markRead, type Saved } from '../../model/index.ts'

/** Сколько номеров в книге, даже если части задач ещё нет. */
const PLANNED: Partial<Record<LifeBookId, number>> = { cho: 900 }
/** Все номера сборника по порядку. Без problem: задачи пока нет, на её месте заглушка. */
export function slotsOf(book: LifeBookId): { n: number; problem?: LifeProblem }[] {
  const known = new Map(lifeBooks[book].map((problem) => [problem.n, problem]))
  return Array.from({ length: PLANNED[book] ?? known.size }, (_, i) => {
    const problem = known.get(i + 1)
    return { n: i + 1, ...(problem && { problem }) }
  })
}
export const findLife = (book: LifeBookId, n: number): LifeProblem =>
  lifeBooks[book].find((problem) => problem.n === n) ?? lifeBooks[book][0]!

// Решённое лежит там же, где прочитанные страницы: так его сливает и отправляет общий прогресс.
// Ключ Чо Чикуна старше второго сборника, менять его нельзя.
const SHELF: Record<LifeBookId, string> = { cho: 'life', senseis: 'life-sl' }
export const keyOf = ({ book, n, key = n }: LifeProblem) => `${SHELF[book]}/${key}`
export const isSolved = ({ read }: Saved, problem: LifeProblem): boolean => !!read[keyOf(problem)]
export const markSolved = (problem: LifeProblem): void => markRead(keyOf(problem))
export const solvedIn = (state: Saved, problems: readonly LifeProblem[]): number =>
  problems.filter((problem) => isSolved(state, problem)).length

/** Соседние по книге, заглушки пропущены. null: дальше некуда. */
export const neighborsOf = ({ book, n }: LifeProblem) => ({
  before: lifeBooks[book].findLast((problem) => problem.n < n) ?? null,
  after: lifeBooks[book].find((problem) => problem.n > n) ?? null,
})
/** Следующая по порядку, после последней снова первая. */
export const lifeAfter = (problem: LifeProblem): LifeProblem =>
  neighborsOf(problem).after ?? lifeBooks[problem.book][0]!

/** Что решать дальше: сначала нерешённое после этого номера, потом пропущенное до него. null: решено всё. */
export function nextLife(state: Saved, book: LifeBookId, after = 0): LifeProblem | null {
  const left = lifeBooks[book].filter((problem) => !isSolved(state, problem))
  return left.find(({ n }) => n > after) ?? left[0] ?? null
}

/** Где остановились: next первая новая за последней решённой, skipped нерешённые до неё. */
export function placeIn(state: Saved, book: LifeBookId) {
  const last = lifeBooks[book].findLast((problem) => isSolved(state, problem))?.n ?? 0
  const left = lifeBooks[book].filter((problem) => !isSolved(state, problem))
  return {
    /** Новых не осталось: первая пропущенная. null: решено всё. */
    next: left.find(({ n }) => n > last) ?? left[0] ?? null,
    skipped: left.filter(({ n }) => n < last),
  }
}

/** Какая доля задач решена: от нуля до единицы. */
export const shareOf = (state: Saved, problems: readonly LifeProblem[]): number =>
  problems.length ? solvedIn(state, problems) / problems.length : 0
