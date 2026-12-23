import { i18n } from '@tropa/i18n'
import type { Skill } from './skill-of.ts'

/** Ступень темы камнями: сколько есть, сколько бывает и сколько пройдено до следующей. */
export function rankOf({ level, max, facts }: Skill) {
  const next = facts[level]
  const part = next && !next.off && next.need ? Math.min(1, (next.have || 0) / next.need) : 0
  return { level, max, part, label: i18n.now.t('Ступень {k} из {m}', { k: level, m: max }) }
}
