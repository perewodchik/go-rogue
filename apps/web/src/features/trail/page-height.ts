// Сколько места нужно под дорогой: в конце стоят ворота, рядом или под ними карточка следующего района.
import { TICKET } from './layout/tail.ts'
import type { RoadLayout } from './layout/types.ts'

export const heightWithGate = ({ low, frame, ticket }: RoadLayout): number =>
  Math.round(Math.max(low + 80, ticket.isBeside ? 0 : ticket.y + TICKET + (frame.phone ? 38 : 0)))
