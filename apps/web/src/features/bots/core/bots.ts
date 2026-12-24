// Кто участвует. Имён здесь нет: у кого есть стиль в движке, тот и играет.
import { districts, type PersonId } from '@tropa/content'
import { type Style, STYLES } from '@tropa/engine'

const known: Partial<Record<string, Style>> = STYLES

/** Соперники в порядке тропы: каждый следующий должен быть сильнее. */
export const ladder: PersonId[] = districts.flatMap(({ people }) => people).filter((id) => known[id])
/** Все, у кого есть стиль. Кто не живёт в районе, стоит последним: его сила зависит от игрока. */
export const bots: PersonId[] = [
  ...ladder,
  ...(Object.keys(STYLES) as PersonId[]).filter((id) => !ladder.includes(id)),
]
export const styleOf = (id: PersonId): Style => known[id]!
/** Отпечаток силы. Другой отпечаток: это уже другой игрок, старые партии о нём ничего не говорят. */
export const printOf = (id: string): string | undefined => known[id] && JSON.stringify(known[id])
