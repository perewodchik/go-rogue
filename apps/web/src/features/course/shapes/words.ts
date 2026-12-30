// Слова, общие для всех занятий про формы.
import { useI18n } from '@tropa/i18n'
import type { Look, Status } from './shape.ts'

export function useWords() {
  const { t } = useI18n()
  const answers: Record<Status, string> = {
    alive: t('Жива'),
    dead: t('Мертва'),
    turn: t('Решает очередь хода'),
    ko: t('Ко'),
  }
  const inText: Record<Status, string> = {
    alive: t('жива'),
    dead: t('мертва'),
    turn: t('решает очередь хода'),
    ko: t('ко'),
  }
  const wrong: Record<Status, string> = {
    alive: t('Нет. Пойдите за соперника: он может что-то испортить?'),
    dead: t('Нет. Пойдите за саму группу: ей ещё есть что спасать?'),
    turn: t('Нет. Проверьте, меняет ли здесь что-нибудь один ход.'),
    ko: t('Нет. Ко здесь не будет, посчитайте ещё раз.'),
  }
  return {
    answer: (status: Status) => answers[status],
    status: (status: Status) => inText[status],
    wrong: (status: Status) => wrong[status],
    /** Чьи ходы стоят на доске. */
    line({ color = 'B' }: Look, who: 'own' | 'foe', line: string) {
      const m = line.split(' ').join(', ')
      return (who === 'own') === (color === 'B')
        ? t('На доске первыми ходят чёрные: {m}.', { m })
        : t('На доске первыми ходят белые: {m}.', { m })
    },
  }
}
