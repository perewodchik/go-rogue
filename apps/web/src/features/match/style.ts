import { type Style, STYLES, type StyleId } from '@tropa/engine'
import { getSaved } from '../../model/index.ts'

/** Нао растёт вместе с человеком: сначала считает дальше, а с горной школы переходит на нейросеть. */
export function styleOf(rival: string): Style {
  const style = STYLES[rival as StyleId] ?? STYLES.nao
  if (rival !== 'nao') return style
  const wins = Object.values(getSaved().beat).reduce((sum, record) => sum + record.w, 0)
  if (wins < 4) return { ...style, visits: style.visits + 300 * wins }
  if (wins < 9) return { ...style, slack: 0, wise: true, visits: 500 + 400 * (wins - 4) }
  return {
    ...style,
    slack: 0,
    neural: true,
    visits: wins >= 18 ? 3 : 1,
    blur: Math.max(0, 0.5 - (wins - 9) * 0.06),
  }
}
/**
 * Сколько миллисекунд соперник думает самое большее. Силу задаёт число вариантов, а это запас
 * для очень медленных телефонов: на обычном ход занимает доли секунды.
 */
export const LONGEST_THOUGHT = 6000
