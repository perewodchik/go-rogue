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

export const termsText = ({ n, komi, counting, handicap, clock }: GameTerms, i18n: Translator): string[] => [
  `${n}×${n}`,
  counting === 'territory' ? i18n.t('Японские правила') : '',
  i18n.t('Коми {k}', { k: i18n.num(komi) }),
  handicap > 1 ? i18n.t('Фора {n} камень|Фора {n} камня|Фора {n} камней', { n: handicap }) : '',
  clockName(clock, i18n),
]
