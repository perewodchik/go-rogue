// Номера страниц сквозные, как в печатной книге. Сколько разворотов займёт глава, зависит от окна и языка.
import type { Manual, ManualPage, ManualPart } from '@tropa/content'

/** Сколько разворотов у каждой главы, по её имени. */
export type Leaves = ReadonlyMap<string, number>

/** Номер левой страницы, с которой начинается глава. Без главы: оглавление части, оно тоже разворот. */
export function firstNumber({ parts }: Manual, leaves: Leaves, part: ManualPart, page?: ManualPage): number {
  const sum = (ids: string[]) => ids.reduce((all, id) => all + (leaves.get(id) ?? 1), 0)
  let before = 0
  for (const each of parts) {
    if (each === part) break
    before += 1 + sum(each.pages)
  }
  if (page) before += 1 + sum(part.pages.slice(0, part.pages.indexOf(page.id)))
  return before * 2 + 1
}
