// Сколько места нужно под дорогой: в конце стоят ворота, под ними карточка следующего района.
import type { Frame } from './layout/frame.ts'
import type { RoadLayout } from './layout/types.ts'

export const ticketWidth = ({ phone, page }: Frame): number => (phone ? Math.min(340, page - 32) : 300)
export const heightWithGate = ({ low, frame }: RoadLayout): number =>
  Math.round(low + (frame.phone ? 330 : 356))
