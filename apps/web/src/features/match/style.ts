import { type Style, STYLES, type StyleId } from '@tropa/engine'
import { getSaved } from '../../model/index.ts'

/** Нао растёт вместе с человеком: чем больше у того побед, тем дальше смотрит. */
export function styleOf(rival: string): Style {
  const style = STYLES[rival as StyleId] ?? STYLES.nao
  if (rival !== 'nao') return style
  const wins = Object.values(getSaved().beat).reduce((sum, record) => sum + record.w, 0)
  return { ...style, visits: 260 + 90 * wins }
}
/** Сколько миллисекунд соперник думает самое большее. */
export const timeToThink = (size: number): number => (size > 9 ? 2400 : 1400)
