import type { Translator } from '@tropa/i18n'
import { canSkip, type RouteStep, type Saved, skipPast } from '../../model/index.ts'
import { go } from '../../nav/index.ts'
import type { CardAction } from './StepCard.tsx'

/** Мимо задач или босса, который никак не даётся. Нет: этот шаг не пропускают. */
export function skipStep(state: Saved, step: RouteStep, { t }: Translator): CardAction | null {
  if (!canSkip(state, step)) return null
  return {
    label: t('Пропустить'),
    run() {
      skipPast(step.id)
      // Остаёмся на тропе: она открывается заново, и следующий шаг или ворота уже доступны.
      go({ screen: 'trail', district: step.district.id }, { replace: true })
    },
  }
}
