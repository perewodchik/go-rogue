// Условия партии словами.
import type { Translator } from '@tropa/i18n'
import type { ClockKind } from '@tropa/protocol'

export interface GameTerms {
  n: number
  komi: number
  handicap: number
  clock: ClockKind
}
const clockName = (clock: ClockKind, { t }: Translator): string =>
  ({ none: t('Без часов'), '10+5': t('10 мин + 5 с за ход'), '20+10': t('20 мин + 10 с за ход') })[clock]

export const termsText = ({ n, komi, handicap, clock }: GameTerms, i18n: Translator): string[] => [
  `${n}×${n}`,
  i18n.t('Коми {k}', { k: i18n.num(komi) }),
  handicap > 1 ? i18n.t('Фора {n} камень|Фора {n} камня|Фора {n} камней', { n: handicap }) : '',
  clockName(clock, i18n),
]
