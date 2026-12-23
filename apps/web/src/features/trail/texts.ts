// Подписи, которые нужны в нескольких местах тропы.
import type { District } from '@tropa/content'
import type { Translator } from '@tropa/i18n'
import { districtCount, isDone, openGame, type RouteStep, type Saved, stepStatus } from '../../model/index.ts'

/** Босс поставил подпись: дорога дальше открыта. */
export const isSigned = (state: Saved, { steps }: District): boolean =>
  !!steps.length && isDone(state, steps.at(-1)!.id)

export const lessonsText = (n: number, { t }: Translator): string => t('{n} урок|{n} урока|{n} уроков', { n })

/** Сколько уроков пройдено. Уроков ещё нет: сколько их будет. */
export function districtText(state: Saved, district: District, translator: Translator): string {
  const { done, all } = districtCount(state, district)
  if (!district.steps.length) return lessonsText(all, translator)
  return translator.t('{a} из {n} урока|{a} из {n} уроков|{a} из {n} уроков', { a: done, n: all })
}

/** Главная кнопка шага. У закрытого её нет. */
export function actionOf(state: Saved, step: RouteStep, { t }: Translator): string | null {
  const status = stepStatus(state, step.id)
  if (status === 'lock') return null
  const again = status === 'done'
  if (step.kind === 'lesson') return again ? t('Повторить') : t('Начать урок')
  if (step.kind === 'story') return again ? t('Посмотреть снова') : t('Подойти')
  if (openGame(state, step.id)) return t('Продолжить партию')
  return again ? t('Сыграть ещё') : t('Сесть за доску')
}
