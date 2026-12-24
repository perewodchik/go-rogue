import { type Style, STYLES, type StyleId } from '@tropa/engine'
import { getSaved } from '../../model/index.ts'

/** Нао растёт вместе с человеком: чем больше у того побед, тем дальше смотрит. */
export function styleOf(rival: string): Style {
  const style = STYLES[rival as StyleId] ?? STYLES.nao
  if (rival !== 'nao') return style
  const wins = Object.values(getSaved().beat).reduce((sum, record) => sum + record.w, 0)
  return { ...style, visits: style.visits + 60 * wins }
}
/**
 * Сколько миллисекунд соперник думает самое большее. Силу задаёт число вариантов, а это запас
 * для очень медленных телефонов: на обычном ход занимает доли секунды.
 */
export const LONGEST_THOUGHT = 6000
