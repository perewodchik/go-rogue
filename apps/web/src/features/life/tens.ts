// Сборник поделён по десять: столько решают за один присест, и конец всегда виден.
import { type LifeProblem, lifeProblems } from '@tropa/content'
import { markRead, type Saved } from '../../model/index.ts'

const TEN = 10
const tenNo = (n: number) => Math.ceil(n / TEN)
export const tens: readonly (readonly LifeProblem[])[] = Array.from(
  { length: tenNo(lifeProblems.at(-1)!.n) },
  (_, i) => lifeProblems.filter(({ n }) => tenNo(n) === i + 1),
)
/** Все номера десятки, как в книге. Без problem: задачи пока нет, на её месте заглушка. */
export function slotsOf(ten: readonly LifeProblem[]): { n: number; problem?: LifeProblem }[] {
  const first = (tenNo(ten[0]!.n) - 1) * TEN + 1
  return Array.from({ length: TEN }, (_, i) => {
    const n = first + i
    return { n, problem: ten.find((own) => own.n === n) }
  })
}
export const tenOf = (n: number): readonly LifeProblem[] =>
  tens.find((ten) => ten.some((problem) => problem.n === n)) ?? tens[0]!
export const lifeCount = lifeProblems.length
export const findLife = (n: number): LifeProblem =>
  lifeProblems.find((problem) => problem.n === n) ?? lifeProblems[0]!

/** clean: решена без ошибок и подсказок. fixed: решена, но не сразу. */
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

/** Следующая по порядку, после последней снова первая. */
export const lifeAfter = (n: number): LifeProblem =>
  lifeProblems.find((problem) => problem.n > n) ?? lifeProblems[0]!

/** Что решать дальше: сначала нерешённое после этой задачи, потом пропущенное до неё. null: решено всё. */
export function nextLife(state: Saved, after = 0): LifeProblem | null {
  const left = lifeProblems.filter((problem) => !markOf(state, problem))
  return left.find(({ n }) => n > after) ?? left[0] ?? null
}
