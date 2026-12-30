import { type Style, STYLES, type StyleId, styleOn } from '@tropa/engine'
import { getSaved } from '../../model/index.ts'

/** Нао растёт вместе с человеком: сначала считает дальше, а с салона переходит на нейросеть. */
export function styleOf(rival: string, size: number): Style {
  const style = rival in STYLES ? styleOn(rival as StyleId, size) : STYLES.nao
  if (rival !== 'nao') return style
  const wins = Object.values(getSaved().beat).reduce((sum, record) => sum + record.w, 0)
  if (wins < 4) return { ...style, visits: style.visits + 300 * wins }
  if (wins < 13) return { ...style, slack: 0, wise: true, visits: 500 + 950 * (wins - 4) }
  return {
    ...style,
    slack: 0,
    neural: true,
    visits: wins >= 18 ? 4 : 1,
    blur: Math.max(0, 0.26 - (wins - 13) * 0.05),
  }
}
/**
 * Сколько миллисекунд соперник думает самое большее. Силу задаёт число вариантов, а это запас
 * для очень медленных телефонов: на обычном ход занимает доли секунды.
 */
export const LONGEST_THOUGHT = 6000
