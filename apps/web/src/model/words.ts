// Фразы, которые живут дольше экрана: в записи партии лежит ключ и значения, переводим при показе.
import { people, personByName, type PersonId } from '@tropa/content'
import { i18n, type Message } from '@tropa/i18n'
import { type Color, otherColor } from '@tropa/go'
import type { FoxResult, Words } from '@tropa/protocol'
import type { SavedGame } from './saved/types.ts'

const isPerson = (name: string): boolean => !!personByName(name)
/** Кто это, если в записи партии ключ персонажа. */
export const findPerson = (key: string | undefined): PersonId | null =>
  key && Object.hasOwn(people, key) ? (key as PersonId) : null
/** Имена людей с тропы переводятся, ники остаются как есть. */
export const phraseText = (message: Message | null | undefined): string => i18n.now.phrase(message, isPerson)

/** Сила: у OGS числом, в файлах и старых записях словами. */
export function rankText(rank: Words | number | null | undefined): string {
  if (typeof rank !== 'number') return phraseText(rank)
  if (Number.isNaN(rank)) return ''
  const { t } = i18n.now
  return rank < 30 ? t('{k} кю', { k: Math.ceil(30 - rank) }) : t('{k} дан', { k: Math.floor(rank - 29) })
}

export const wonBy = (black: boolean, margin: number): Words => ({
  t: black ? 'Чёрные выиграли, разница {k}' : 'Белые выиграли, разница {k}',
  v: { k: margin },
})

/** Чем кончилась партия на Fox. names: ники игроков. */
export function foxSum(result: FoxResult | null, names: Record<Color, string>): Words {
  if (!result || result.by === 'void') return { t: 'Партия не засчитана' }
  const { winner, by, diff } = result
  if (!winner) return { t: by === 'score' ? 'Ничья' : 'Партия окончена' }
  const isBlack = winner === 'B'
  if (by === 'score' && diff) return wonBy(isBlack, diff)
  if (by === 'resign') return { t: '{foe} сдаётся', v: { foe: names[otherColor(winner)] } }
  if (by === 'time') return { t: isBlack ? 'Чёрные выиграли по времени' : 'Белые выиграли по времени' }
  return { t: isBlack ? 'Чёрные выиграли' : 'Белые выиграли' }
}

const number = (text: string) => Number(text.replace(',', '.'))
/** Записи, сделанные до того, как у строк появились подстановки. */
const OLD: [RegExp, (parts: string[]) => Message][] = [
  [
    /^Вы ([\d,]+), (.+) ([\d,]+)$/,
    ([, mine, foe, theirs]) => ({
      t: 'Вы {a}, {foe} {b}',
      v: { a: number(mine!), foe: foe!, b: number(theirs!) },
    }),
  ],
  [/^(.+) сдаётся$/, ([, foe]) => ({ t: '{foe} сдаётся', v: { foe: foe! } })],
  [
    /^(.+) снимает камень (раньше|первой)$/,
    ([, foe]) => ({ t: '{foe} снимает камень раньше', v: { foe: foe! } }),
  ],
  [/^(Чёрные|Белые) выиграли, разница ([\d,]+)$/, ([, who, k]) => wonBy(who === 'Чёрные', number(k!))],
  [
    /^(Чёрные|Белые) выиграли, соперник сдался$/,
    ([, who]) => ({
      t: who === 'Чёрные' ? 'Чёрные выиграли, белые сдались' : 'Белые выиграли, чёрные сдались',
    }),
  ],
  [
    /^(Чёрные|Белые) выиграли(, время вышло| по времени)$/,
    ([, who]) => ({ t: who === 'Чёрные' ? 'Чёрные выиграли по времени' : 'Белые выиграли по времени' }),
  ],
  [/^(Чёрные|Белые) выиграли/, ([, who]) => ({ t: who === 'Чёрные' ? 'Чёрные выиграли' : 'Белые выиграли' })],
]

/** Итог партии словами. */
export function sumText({ sum }: Pick<SavedGame, 'sum'>): string {
  if (typeof sum !== 'string') return phraseText(sum)
  for (const [shape, toMessage] of OLD) {
    const parts = shape.exec(sum)
    if (parts) return phraseText(toMessage(parts))
  }
  return i18n.now.t(sum)
}
