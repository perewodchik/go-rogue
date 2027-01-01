// Сборник частями по сто номеров, в каждой части четыре секции по двадцать пять.
import type { LifeBookId, LifeProblem } from '@tropa/content'
import { sets, slotsOf } from './sets.ts'

const PART = 100
const SECTION = 25

export interface Section {
  /** Первый и последний номер. */
  a: number
  b: number
  /** Все номера по порядку. Без problem: задачи пока нет. */
  slots: readonly { n: number; problem?: LifeProblem }[]
  problems: readonly LifeProblem[]
}
export interface Part {
  no: number
  problems: readonly LifeProblem[]
  sections: readonly Section[]
}

const chunk = <T>(list: readonly T[], size: number): T[][] =>
  Array.from({ length: Math.ceil(list.length / size) }, (_, i) => list.slice(i * size, (i + 1) * size))

const cut = (book: LifeBookId): readonly Part[] =>
  chunk(sets[book].flatMap(slotsOf), PART).map((slots, i) => {
    const sections = chunk(slots, SECTION).map((own) => ({
      ...{ a: own[0]!.n, b: own.at(-1)!.n, slots: own },
      problems: own.flatMap(({ problem }) => problem ?? []),
    }))
    return { no: i + 1, sections, problems: sections.flatMap(({ problems }) => problems) }
  })
export const parts: Readonly<Record<LifeBookId, readonly Part[]>> = {
  cho: cut('cho'),
  senseis: cut('senseis'),
}

const has = (n: number) => (section: Section) => section.a <= n && n <= section.b
export const partOf = (book: LifeBookId, n: number): Part =>
  parts[book].find(({ sections }) => sections.some(has(n))) ?? parts[book][0]!
export const sectionOf = (book: LifeBookId, n: number): Section =>
  partOf(book, n).sections.find(has(n)) ?? parts[book][0]!.sections[0]!

/** Номер, на который смотрели или который решали последним: к его секции и возвращаемся из-за стола. */
const seen = new Map<LifeBookId, number>()
export const lastSeen = (book: LifeBookId): number | undefined => seen.get(book)
export const see = (book: LifeBookId, n: number): void => void seen.set(book, n)
