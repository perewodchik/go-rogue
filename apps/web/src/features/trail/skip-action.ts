import type { Translator } from '@tropa/i18n'
import { type BranchAhead, skipBranch } from '../../model/index.ts'
import { open } from '../../nav/index.ts'
import type { CardAction } from './StepCard.tsx'

/** Мимо ветки к следующему шагу дороги. Нет: дальше по дороге идти некуда. */
export function skipAction({ branch, onward }: BranchAhead, { t }: Translator): CardAction | null {
  if (!onward) return null
  return {
    label: t('Пропустить и идти дальше'),
    run() {
      skipBranch(branch.at)
      open({ kind: 'step', step: onward.id })
    },
  }
}
