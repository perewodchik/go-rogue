// Подписи, которые нужны в нескольких местах тропы.
import type { District } from '@tropa/content'
import type { Translator } from '@tropa/i18n'
import {
  districtCount,
  isDone,
  isExamPassed,
  isPassed,
  openGame,
  type RouteStep,
  type Saved,
  stepStatus,
} from '../../model/index.ts'

/** Босс поставил подпись. */
export const isSigned = (state: Saved, { steps }: District): boolean => isDone(state, steps.at(-1)!.id)
/** Дорога в следующий район открыта: подпись есть или босса пропустили. */
export const isOpen = (state: Saved, { steps }: District): boolean => isPassed(state, steps.at(-1)!)

export const lessonsText = (n: number, { t }: Translator): string => t('{n} урок|{n} урока|{n} уроков', { n })

/** Сколько уроков пройдено. */
export function districtText(state: Saved, district: District, translator: Translator): string {
  const { done, all } = districtCount(state, district)
  return translator.t('{a} из {n} урока|{a} из {n} уроков|{a} из {n} уроков', { a: done, n: all })
}

/** Главная кнопка шага. У закрытого её нет. */
export function actionOf(state: Saved, step: RouteStep, { t }: Translator): string | null {
  const status = stepStatus(state, step.id)
  if (status === 'lock') return null
  const again = status === 'done'
  if (step.kind === 'lesson') return again ? t('Повторить') : t('Начать урок')
  if (step.kind === 'tasks' && step.exam)
    return isExamPassed(state, step.district) ? t('Сдать ещё раз') : t('Сдать экзамен')
  if (step.kind === 'tasks') return again ? t('Решить ещё раз') : t('Решать')
  if (step.kind === 'story') return again ? t('Посмотреть снова') : t('Подойти')
  if (openGame(state, step.id)) return t('Продолжить партию')
  return again ? t('Сыграть ещё') : t('Сесть за доску')
}

export const tasksText = (n: number, { t }: Translator): string => t('{n} задача|{n} задачи|{n} задач', { n })
