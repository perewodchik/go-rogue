// Силу, залы и итоги Fox называет числами. Здесь они становятся словами.
import { otherColor } from '@tropa/go'
import { i18n } from '@tropa/i18n'
import type { FoxFlaw, FoxGame, FoxHall, Words } from '@tropa/protocol'
import { rankText, wonBy } from '../../../model/index.ts'

/** 0 это 18 кю, 18 это 1 дан. Дальше профессионалы, у них два ряда чисел. */
const PRO = 27
const PRO_AGAIN = 100
/** Во всём приложении 30 это 1 дан. */
const SHIFT = 12
export function rankOf(grade: number | null): Words | number | undefined {
  if (grade === null || grade < 0) return undefined
  if (grade < PRO) return grade + SHIFT
  const k = grade >= PRO_AGAIN ? grade - PRO_AGAIN + 1 : grade - PRO + 1
  return k <= 9 ? { t: '{k} дан про', v: { k } } : undefined
}
export const gradeText = (grade: number | null): string => rankText(rankOf(grade))

const QUICK = 60
const USUAL = 600
export function hallName({ main }: FoxHall): string {
  const { t } = i18n.now
  return main <= QUICK ? t('Быстрая') : main <= USUAL ? t('Обычная') : t('Долгая')
}
/** «5 мин, потом 3 × 30 с». */
export function hallTime({ main, periods, byo }: FoxHall): string {
  const { t } = i18n.now
  const first = main % 60 ? t('{n} с', { n: main }) : t('{n} мин', { n: main / 60 })
  if (!periods) return first
  const then = t('{p} × {s} с', { p: periods, s: byo })
  return main ? t('{a}, потом {b}', { a: first, b: then }) : then
}

export function flawText(flaw: FoxFlaw): string {
  const { t } = i18n.now
  return {
    password: t('Логин или пароль не подходят.'),
    refused: t('Fox не пустил. Попробуйте войти в их программе: там будет видно почему.'),
    silent: t('Fox не отвечает. Попробуйте ещё раз чуть позже.'),
    kicked: t('В этот аккаунт вошли с другого устройства, поэтому здесь связь закрыта.'),
  }[flaw]
}

/** Итог хранится ключом, а не готовой строкой: в истории её прочтут на другом языке. */
export function resultWords({ result, players }: FoxGame): Words {
  if (!result || result.by === 'void') return { t: 'Партия не засчитана' }
  const { winner, by, diff } = result
  if (!winner) return { t: by === 'score' ? 'Ничья' : 'Партия окончена' }
  const isBlack = winner === 'B'
  if (by === 'score' && diff) return wonBy(isBlack, diff)
  if (by === 'resign') return { t: '{foe} сдаётся', v: { foe: players[otherColor(winner)].name } }
  if (by === 'time') return { t: isBlack ? 'Чёрные выиграли по времени' : 'Белые выиграли по времени' }
  return { t: isBlack ? 'Чёрные выиграли' : 'Белые выиграли' }
}
