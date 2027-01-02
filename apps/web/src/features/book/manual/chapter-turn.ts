// Листать справочник подряд: развороты главы, за последним следующая глава, перед первым прошлая.
import type { Manual, ManualPage } from '@tropa/content'
import { go } from '../../../nav/index.ts'
import type { Turn } from '../spread/turn.ts'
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

/** Куда ведёт край книги. Перед первой главой оглавление, дальше главы подряд. */
export function chapterTurn(manual: Manual, page: ManualPage, by: 1 | -1): Turn {
  if (by > 0) {
    const next = nextOf(manual, page)
    return { go: () => open(next?.id ?? 'c1') }
  }
  const all = inOrder(manual)
  const before = all[all.indexOf(page) - 1]?.id
  if (!before) return { go: () => open(partAddress(manual, partOf(manual, page))) }
  return {
    go: () => {
      openAtEnd(before)
      open(before)
    },
  }
}
/** Оглавление в начале книги: с него листают только вперёд, к первой главе части. */
export function contentsTurn(_manual: Manual, part: Manual['parts'][number], by: 1 | -1): Turn | undefined {
  if (by < 0) return undefined
  return { go: () => open(part.pages[0]!) }
}
