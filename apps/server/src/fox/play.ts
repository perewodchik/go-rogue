import type { FoxAction } from '@tropa/protocol'
import { need } from '../fault.ts'
import type { Untrusted } from '../http/messages.ts'
import type { FoxTable } from './FoxTable.ts'

/** Что человек делает за доской. */
export function playAt(table: FoxTable | null, { type, k, p, yes }: Untrusted<FoxAction>): void {
  need(table && !table.isOver, 'phase', 409)
  if (type === 'move') table.move(k, p)
  else if (type === 'pass') table.pass(k)
  else if (type === 'count') table.askCount(k)
  else if (type === 'answer') table.answer(yes === true)
  else if (type === 'undo' || type === 'draw') table.pleas.ask(type, k)
  else if (type === 'reply') table.pleas.reply(yes === true)
  else if (type === 'resign') table.resign()
  else need(false, 'type')
}
