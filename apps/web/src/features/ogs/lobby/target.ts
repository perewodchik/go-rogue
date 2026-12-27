import type { Offer } from '../core/offers.ts'

/** Что в карточке справа: своя заявка, вызов по нику, чужая заявка или бот. */
export type Target =
  { kind: 'own' } | { kind: 'call' } | { kind: 'offer'; offer: Offer } | { kind: 'bot'; id: number }

export interface ListProps {
  choice: Target
  onChoose(choice: Target): void
}
