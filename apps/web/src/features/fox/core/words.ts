// Силу, залы и итоги Fox называет числами. Здесь они становятся словами.
import { i18n } from '@tropa/i18n'
import type { FoxFlaw, FoxGame, FoxHall, Words } from '@tropa/protocol'
import { foxRank, foxSum, rankText } from '../../../model/index.ts'

export const gradeText = (grade: number | null): string => rankText(foxRank(grade))

const QUICK = 60
const USUAL = 600
export function hallName({ main }: FoxHall): string {
  const { t } = i18n.now
  return main <= QUICK ? t('Быстрая') : main <= USUAL ? t('Обычная') : t('Долгая')
}
export function mainTime({ main }: FoxHall): string {
  const { t } = i18n.now
  return main % 60 ? t('{n} с', { n: main }) : t('{n} мин', { n: main / 60 })
}
/** «5 мин, потом 3 × 30 с». */
export function hallTime(hall: FoxHall): string {
  const { t } = i18n.now
  const { main, periods, byo } = hall
  const first = mainTime(hall)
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
export const resultWords = ({ result, players }: FoxGame): Words =>
  foxSum(result, { B: players.B.name, W: players.W.name })
