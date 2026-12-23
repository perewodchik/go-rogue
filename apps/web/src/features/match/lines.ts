import { type LineEvent, type PersonId, rivalLines } from '@tropa/content'
import { i18n } from '@tropa/i18n'

/** Одна из реплик соперника на этот случай. Молчит, если сказать нечего. */
export function lineOf(rival: PersonId, event: LineEvent): string {
  const lines = rivalLines[rival]?.[event]
  return lines?.length ? i18n.now.t(lines[Math.floor(Math.random() * lines.length)]!) : ''
}
