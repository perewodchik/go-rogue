// Номера страниц сквозные, как в печатной книге. Сколько разворотов займёт глава, зависит от окна и языка.
import type { Manual, ManualPage, ManualPart } from '@tropa/content'

/** Сколько разворотов у каждой главы, по её имени. */
export type Leaves = ReadonlyMap<string, number>

/** Левая страница главы. Без главы: единое оглавление в начале книги (стр. 1–2). */
export function firstNumber({ parts }: Manual, leaves: Leaves, part: ManualPart, page?: ManualPage): number {
  if (!page) return 1
  const sum = (ids: string[]) => ids.reduce((all, id) => all + (leaves.get(id) ?? 1), 0)
  let before = 1
  for (const each of parts) {
    if (each === part) break
    before += sum(each.pages)
  }
  before += sum(part.pages.slice(0, part.pages.indexOf(page.id)))
  return before * 2 + 1
}
