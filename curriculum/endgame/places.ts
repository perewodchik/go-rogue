// Все места доски с ценами. Нет ответа: место слишком большое или зависит от ко.
import type { Point } from '../../packages/go/src/index.ts'
import { Area, areasOf, gridOf, pointOn, TooBig } from './areas.ts'
import { outcome, priceOf } from './games.ts'
import type { Stones } from './kata.ts'

export interface Place {
  points: Point[]
  /** Средний счёт места, плюс у чёрных. */
  count: number
  /** Сколько приносит один ход. */
  heat: number
  sente: 'B' | 'W' | 'both' | null
  /** Чем кончится место, если первыми пойдут чёрные и если белые. */
  black: number
  white: number
  /** Есть ли ко в каких-нибудь ходах. На цену оно не влияет. */
  hasKo: boolean
}
export const REACH = 3

export function readPlaces(stones: Stones, most = 9, reach = REACH): Place[] | null {
  const grid = gridOf(stones)
  const places: Place[] = []
  const areas = areasOf(grid, reach)
  if (areas.some((points) => points.length > most)) return null
  for (const points of areas) {
    try {
      const [one, two] = ([1, 2] as const).map((master) => {
        const area = new Area(grid, points, master)
        const { game } = area
        return { ...priceOf(game), black: outcome([game], true), white: outcome([game], false), hasKo: area.hasKo }
      })
      const { hasKo, ...price } = one!
      if (Object.entries(price).some(([name, value]) => name !== 'hasKo' && value !== two![name as 'heat'])) return null
      if (!Number.isInteger(price.black) || !Number.isInteger(price.white)) return null
      places.push({ points: points.map((point) => pointOn(grid, point)), ...price, hasKo })
    } catch (error) {
      if (error instanceof TooBig) return null
      throw error
    }
  }
  return places
}
