// Листать учебник подряд: развороты главы, за последним следующая глава, перед первым прошлая.
import type { Manual, ManualPage } from '@tropa/content'
import { go } from '../../../nav/index.ts'
import type { Turn } from '../spread/flip.ts'
import { pagesOf, partAddress, partOf } from './parts.ts'
import { openAtEnd } from './use-pages.ts'

const open = (page: string) => go({ screen: 'book', place: { shelf: 'manual', page } })
const inOrder = (manual: Manual): ManualPage[] =>
  pagesOf(
    manual,
    manual.parts.flatMap(({ pages }) => pages),
  )
export const nextOf = (manual: Manual, page: ManualPage): ManualPage | undefined => {
  const all = inOrder(manual)
  return all[all.indexOf(page) + 1]
}

/** Куда ведёт край книги. Первая глава части листается назад к её оглавлению. */
export function chapterTurn(manual: Manual, page: ManualPage, by: 1 | -1): Turn {
  if (by > 0) {
    const next = nextOf(manual, page)
    return { go: () => open(next?.id ?? 'c1') }
  }
  const part = partOf(manual, page)
  const before = part.pages[part.pages.indexOf(page.id) - 1]
  if (!before) return { go: () => open(partAddress(manual, part)) }
  return {
    go: () => {
      openAtEnd(before)
      open(before)
    },
  }
}
/** С оглавления: вперёд к первой главе части, назад к последней главе прошлой части. */
export function contentsTurn(manual: Manual, part: Manual['parts'][number], by: 1 | -1): Turn | undefined {
  if (by > 0) return { go: () => open(part.pages[0]!) }
  const last = manual.parts[manual.parts.indexOf(part) - 1]?.pages.at(-1)
  if (!last) return undefined
  return {
    go: () => {
      openAtEnd(last)
      open(last)
    },
  }
}
