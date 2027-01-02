// Части справочника и их страницы. В адресе часть стоит под номером, как глава записок: c1, c2.
import type { Manual, ManualPage, ManualPart } from '@tropa/content'
import type { Saved } from '../../../model/index.ts'

export const pagesOf = ({ pages }: Manual, ids: string[]): ManualPage[] =>
  ids.flatMap((id) => pages.find((page) => page.id === id) ?? [])

export const partOf = ({ parts }: Manual, page: ManualPage): ManualPart =>
  parts.find(({ id }) => id === page.part)!
export const partAddress = ({ parts }: Manual, part: ManualPart): string => `c${parts.indexOf(part) + 1}`
export const partAt = ({ parts }: Manual, address = ''): ManualPart | undefined =>
  /^c\d$/.test(address) ? parts[Number(address[1]) - 1] : undefined

/** Который это разворот книги: оглавление всегда в самом начале (0), дальше главы по порядку. */
export function spreadOf({ parts }: Manual, part: ManualPart, page?: ManualPage): number {
  if (!page) return 0
  const before = parts.slice(0, parts.indexOf(part)).reduce((sum, { pages }) => sum + pages.length, 0)
  return 1 + before + part.pages.indexOf(page.id)
}

export const isRead = (state: Saved, { id }: ManualPage): boolean => !!state.read[`manual/${id}`]
