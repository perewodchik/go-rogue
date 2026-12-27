// Условия партии словами.
import type { Counting } from '@tropa/go'
import type { Translator } from '@tropa/i18n'
import type { ClockKind } from '@tropa/protocol'

export interface GameTerms {
  n: number
  komi: number
  counting?: Counting
  handicap: number
  clock: ClockKind
}
const clockName = (clock: ClockKind, { t }: Translator): string =>
  ({
    none: t('Без часов'),
    day: t('День на ход'),
    '10+5': t('10 мин + 5 с за ход'),
    '20+10': t('20 мин + 10 с за ход'),
  })[clock]

/** Самое нужное, на одну строку. */
export const briefTerms = ({ n, komi, handicap }: Omit<GameTerms, 'clock'>, i18n: Translator): string[] => [
  `${n}×${n}`,
  i18n.t('Коми {k}', { k: i18n.num(komi) }),
  handicap > 1 ? i18n.t('Фора {n} камень|Фора {n} камня|Фора {n} камней', { n: handicap }) : '',
]
export function termsText(terms: GameTerms, i18n: Translator): string[] {
  const [size = '', ...rest] = briefTerms(terms, i18n)
  const rules = terms.counting === 'territory' ? i18n.t('Японские правила') : ''
  return [size, rules, ...rest, clockName(terms.clock, i18n)]
}
