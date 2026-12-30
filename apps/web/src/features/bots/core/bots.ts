// Кто участвует. Имён здесь нет: у кого есть стиль в движке, тот и играет.
import { districts, people, type PersonId } from '@tropa/content'
import { type Style, STYLES, type StyleId, styleOn } from '@tropa/engine'

const plays = (id: string): id is StyleId => id in STYLES

/** Соперники в порядке тропы: каждый следующий должен быть сильнее. */
export const ladder: PersonId[] = districts.flatMap((district) => district.people).filter(plays)
/** Все, у кого есть стиль. Кто не живёт в районе, стоит последним: его сила зависит от игрока. */
export const bots: PersonId[] = [
  ...ladder,
  ...(Object.keys(STYLES) as PersonId[]).filter((id) => !ladder.includes(id) && !people[id].gone),
]
export const styleOf = (id: PersonId, size = 9): Style => styleOn(id, size)
/**
 * Отпечаток силы. Другой отпечаток: это уже другой игрок, старые партии о нём ничего не говорят.
 * Без доски отпечаток общий: у кого сила на досках разная, у того в нём обе.
 */
export function printOf(id: string, size?: number): string | undefined {
  if (!plays(id)) return undefined
  const styles = size ? [styleOn(id, size)] : new Set([styleOn(id, 9), styleOn(id, 13)])
  return [...styles].map((style) => JSON.stringify(style)).join()
}
