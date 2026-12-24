// Части учебника и их страницы. В адресе часть стоит под номером, как глава записок: c1, c2.
import type { Manual, ManualPage, ManualPart } from '@tropa/content'
import type { Saved } from '../../../model/index.ts'

export const pagesOf = ({ pages }: Manual, ids: string[]): ManualPage[] =>
  ids.flatMap((id) => pages.find((page) => page.id === id) ?? [])

export const partOf = ({ parts }: Manual, page: ManualPage): ManualPart =>
  parts.find(({ id }) => id === page.part)!
export const partAddress = ({ parts }: Manual, part: ManualPart): string => `c${parts.indexOf(part) + 1}`
export const partAt = ({ parts }: Manual, address = ''): ManualPart | undefined =>
  /^c\d$/.test(address) ? parts[Number(address[1]) - 1] : undefined

export const isRead = (state: Saved, { id }: ManualPage): boolean => !!state.read[`manual/${id}`]
