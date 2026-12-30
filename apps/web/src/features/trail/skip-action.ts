import type { Translator } from '@tropa/i18n'
import {
  type BranchAhead,
  canSkip,
  currentStep,
  getSaved,
  type RouteStep,
  type Saved,
  skipPast,
} from '../../model/index.ts'
import { go, open } from '../../nav/index.ts'
import type { CardAction } from './StepCard.tsx'

/** Мимо ветки к следующему шагу дороги. Нет: дальше по дороге идти некуда. */
export function skipAction({ branch, onward }: BranchAhead, { t }: Translator): CardAction | null {
  if (!onward) return null
  return {
    label: t('Пропустить и идти дальше'),
    run() {
      skipPast(branch.at)
      open({ kind: 'step', step: onward.id })
    },
  }
}

/** Мимо задач или босса, который никак не даётся. Нет: этот шаг не пропускают. */
export function skipStep(state: Saved, step: RouteStep, { t }: Translator): CardAction | null {
  if (!canSkip(state, step)) return null
  return {
    label: t('Пропустить и идти дальше'),
    run() {
      skipPast(step.id)
      const next = currentStep(getSaved())
      if (next?.district === step.district) open({ kind: 'step', step: next.id })
      // За ворота человек проходит сам: тропа открывается заново, уже с поднятыми занавесками.
      else go({ screen: 'trail', district: step.district.id }, { replace: true })
    },
  }
}
