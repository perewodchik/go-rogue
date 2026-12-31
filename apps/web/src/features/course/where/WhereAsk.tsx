// Позиция «Где ходить?»: у каждого варианта цена и причина.
import { useI18n } from '@tropa/i18n'
import { useMemo } from 'react'
import { ChoiceAsk } from './ChoiceAsk.tsx'
import type { Position } from './positions.ts'
import { choiceOf } from './reason.ts'

interface WhereAskProps {
  position: Position
  count: string
  onNext(): void
}
export function WhereAsk({ position: { setup, answers }, count, onNext }: WhereAskProps) {
  const translator = useI18n()
  const { t } = translator
  const choices = useMemo(() => answers.map((answer) => choiceOf(translator, answer)), [translator, answers])
  return (
    <ChoiceAsk
      {...{ setup, choices, count, onNext }}
      title={t('Куда пойдут чёрные?')}
      ask={t('Последний ход соперника отмечен точкой.')}
    />
  )
}
