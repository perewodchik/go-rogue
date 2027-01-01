// Чо Чикун растёт сотнями: сотня это одна таблица, на месте недостающих задач пустые номера.
// Задачи Sensei's Library идут подряд, их немного, и они все в одной таблице.
import { type LifeBookId, lifeBooks, type LifeProblem } from '@tropa/content'
import { markRead, type Saved } from '../../model/index.ts'

const SIZE = 100
/** Докуда размечен сборник, даже если последних задач ещё нет. */
const PLANNED: Partial<Record<LifeBookId, number>> = { cho: 900 }
const setNo = (n: number) => Math.ceil(n / SIZE)
/** Задачи одной таблицы: сотня или весь сборник. */
export type LifeSet = readonly LifeProblem[]
const setsOf = (problems: readonly LifeProblem[]): readonly LifeSet[] =>
  Array.from({ length: setNo(problems.at(-1)!.n) }, (_, i) => problems.filter(({ n }) => setNo(n) === i + 1))
export const sets: Readonly<Record<LifeBookId, readonly LifeSet[]>> = {
  cho: setsOf(lifeBooks.cho),
  senseis: [lifeBooks.senseis],
}
/** Сборник не разбит на сотни. */
export const isWhole = ({ book }: LifeProblem): boolean => sets[book].length === 1
/** Все номера таблицы, как в книге. Без problem: задачи пока нет, на её месте заглушка. */
export function slotsOf(set: LifeSet): { n: number; problem?: LifeProblem }[] {
  const { book, n } = set[0]!
  if (!PLANNED[book]) return set.map((problem) => ({ n: problem.n, problem }))
  const first = (setNo(n) - 1) * SIZE + 1
  const last = PLANNED[book]
  return Array.from({ length: Math.min(SIZE, last - first + 1) }, (_, i) => {
    const problem = set.find((own) => own.n === first + i)
    return { n: first + i, ...(problem && { problem }) }
  })
}
export const setOf = ({ book, n }: LifeProblem): LifeSet =>
  sets[book].find((set) => set.some((problem) => problem.n === n))!
/** Первый и последний номер таблицы. */
export const rangeOf = (set: LifeSet) => ({ a: slotsOf(set)[0]!.n, b: slotsOf(set).at(-1)!.n })
export const findLife = (book: LifeBookId, n: number): LifeProblem =>
  lifeBooks[book].find((problem) => problem.n === n) ?? lifeBooks[book][0]!

// Решённое лежит там же, где прочитанные страницы: так его сливает и отправляет общий прогресс.
// Ключ Чо Чикуна старше второго сборника, менять его нельзя.
const SHELF: Record<LifeBookId, string> = { cho: 'life', senseis: 'life-sl' }
export const keyOf = ({ book, n }: LifeProblem) => `${SHELF[book]}/${n}`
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
