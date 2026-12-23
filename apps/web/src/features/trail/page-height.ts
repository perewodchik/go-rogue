// Сколько места нужно под дорогой: в конце стоят ворота и карточка следующего района.
import type { Frame } from './layout/frame.ts'
import type { RoadLayout } from './layout/types.ts'

export const ticketWidth = ({ phone, page }: Frame): number => (phone ? Math.min(340, page - 32) : 300)
/** Карточка помещается сбоку от ворот, иначе она под ними. */
export function isTicketBeside({ gate, frame }: RoadLayout): boolean {
  const edge = gate.x + gate.side * (150 * gate.scale + 26)
  return (
    !frame.phone &&
    frame.width / 2 - 16 - Math.abs(edge) >= ticketWidth(frame) &&
    Math.sign(edge) === gate.side
  )
}
export function heightWithGate(layout: RoadLayout): number {
  if (isTicketBeside(layout)) return Math.round(layout.low + 56)
  return Math.round(layout.low + (layout.frame.phone ? 330 : 356))
}
