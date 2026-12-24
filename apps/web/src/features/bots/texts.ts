import { phraseText, wonBy } from '../../model/index.ts'
import type { BotGame } from './core/ledger.ts'

/** «Чёрные выиграли, разница 7,5» */
export function resultText({ winner, margin }: BotGame): string {
  if (margin !== null) return phraseText(wonBy(winner === 'B', margin))
  return phraseText(
    winner === 'B' ? { t: 'Чёрные выиграли, белые сдались' } : { t: 'Белые выиграли, чёрные сдались' },
  )
}
