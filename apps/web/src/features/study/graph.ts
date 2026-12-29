// График счёта: где на нём каждый ход и где проиграли много очков.
import type { Color } from '@tropa/go'

export interface Dot {
  id: number
  /** Доли ширины и высоты. */
  x: number
  y: number
  /** Сколько очков этот ход отдал. */
  lost: number
}
/** Меньше стольких очков от середины до края не бывает: иначе ровная партия выглядела бы скачками. */
const LEAST_SCALE = 10
/** Малая сеть ошибается на пару очков, поэтому промахом считаем только большую потерю. */
export const BLUNDER = 6

/** Порядок счёта: сначала редкие ходы по всей партии, потом между ними. Вид графика ясен сразу. */
export function coarseFirst(line: readonly number[]): number[] {
  let step = 1
  while (step < line.length - 1) step *= 2
  const order = new Set<number>()
  for (; step >= 1; step /= 2) for (let i = 0; i < line.length; i += step) order.add(line[i]!)
  return [...order]
}

interface Step {
  id: number
  /** Кто сделал этот ход. Нет у начальной позиции. */
  by: Color | null
}
export function dotsOf(line: readonly Step[], leads: ReadonlyMap<number, number>): Dot[] {
  const values = line.flatMap(({ id }) => leads.get(id) ?? [])
  const scale = Math.max(LEAST_SCALE, ...values.map(Math.abs))
  return line.flatMap(({ id, by }, i) => {
    const lead = leads.get(id)
    if (lead === undefined) return []
    const before = i ? leads.get(line[i - 1]!.id) : undefined
    const lost = before === undefined || !by ? 0 : (before - lead) * (by === 'B' ? 1 : -1)
    // У самых краёв линию не срезает.
    return { id, x: line.length > 1 ? i / (line.length - 1) : 0, y: 0.5 - (lead / scale) * 0.44, lost }
  })
}
