// График счёта: где на нём каждый ход и где проиграли много очков.
import type { Color } from '@tropa/go'

export interface Dot {
  id: number
  /** Доли ширины и высоты. */
  x: number
  y: number
  /** Который по счёту. */
  count: number
  by: Color | null
  /** На сколько очков впереди чёрные. */
  lead: number
  /** Сколько очков этот ход отдал. */
  lost: number
}
/** Меньше стольких очков от верха до низа не бывает: иначе ровная партия выглядела бы скачками. */
const LEAST_SCALE = 20
/** Столько очков видно и на той стороне, которая впереди не была. */
const ASIDE = 5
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
  const scale = scaleOf(line, leads)
  return line.flatMap(({ id, by }, i) => {
    const lead = leads.get(id)
    if (lead === undefined) return []
    const before = i ? leads.get(line[i - 1]!.id) : undefined
    const lost = before === undefined || !by ? 0 : (before - lead) * (by === 'B' ? 1 : -1)
    const x = line.length > 1 ? i / (line.length - 1) : 0
    return { ...{ id, x, y: heightAt(lead, scale) }, ...{ count: i, by, lead, lost } }
  })
}
/** Счёт у верхнего и нижнего края. */
export interface Scale {
  top: number
  bottom: number
}
export function scaleOf(line: readonly Step[], leads: ReadonlyMap<number, number>): Scale {
  const values = line.flatMap(({ id }) => leads.get(id) ?? [])
  const [top, bottom] = [Math.max(ASIDE, ...values), Math.min(-ASIDE, ...values)]
  const more = Math.max(0, LEAST_SCALE - top + bottom) / 2
  return { top: top + more, bottom: bottom - more }
}
/** Доля высоты сверху. У самых краёв линию не срезает. */
export const heightAt = (lead: number, { top, bottom }: Scale) =>
  0.06 + (0.88 * (top - lead)) / (top - bottom)

// Подписи: всё в пикселях, наезжать друг на друга им нельзя.

export interface Size {
  width: number
  height: number
}
/** Подпись на оси. at: пикселей от начала оси до её середины. */
export interface Tick {
  value: number
  at: number
}
const LINE = 18
/** Столько места по ширине нужно номеру хода. */
const NUMBER = 34
const fit = (at: number, half: number, whole: number) => Math.max(half, Math.min(whole - half, at))
/** Первые важнее: кто наехал на них, пропадает. */
const sparse = (ticks: Tick[], apart: number): Tick[] =>
  ticks.reduce<Tick[]>(
    (kept, tick) => (kept.some(({ at }) => Math.abs(at - tick.at) < apart) ? kept : [...kept, tick]),
    [],
  )

const POINTS = [200, 150, 100, 80, 60, 50, 40, 30, 20, 15, 10, 5]
/** Очки слева. Первым счёт на открытом ходу, если он известен. */
export function leadTicks(scale: Scale, here: number | undefined, height: number): Tick[] {
  const within = (most: number) => POINTS.find((points) => points <= most)!
  const ends = [within(scale.top), -within(-scale.bottom)].sort((a, b) => Math.abs(b) - Math.abs(a))
  const values = [...(here === undefined ? [] : [Math.round(here)]), ...ends, 0]
  return sparse(
    values.map((value) => ({ value, at: fit(heightAt(value, scale) * height, LINE / 2, height) })),
    LINE,
  )
}

const STEPS = [1, 2, 5, 10, 20, 25, 50, 100, 200]
/** Номера ходов снизу. Первым открытый ход. */
export function countTicks(last: number, here: number, width: number): Tick[] {
  const step = STEPS.find((step) => (step / last) * width >= NUMBER * 1.4) ?? last
  const round = Array.from({ length: Math.floor(last / step) + 1 }, (_, i) => i * step)
  return sparse(
    [here, ...round].map((value) => ({ value, at: fit((value / last) * width, NUMBER / 2 - 4, width) })),
    NUMBER,
  )
}

const DOT = 6
const isNear = (at: number, length: number) => at > -DOT && at < length + DOT

/** Подпись к промаху: левый верхний угол. */
export interface Miss {
  dot: Dot
  left: number
  top: number
}
export const MISS: Size = { width: 34, height: LINE }
/** Главные промахи, самый большой первым. Остальные на графике только мешали бы. */
const MOST_MISSES = 6
export const worstOf = (dots: readonly Dot[]): Dot[] =>
  dots
    .filter(({ lost }) => lost >= BLUNDER)
    .sort((a, b) => b.lost - a.lost)
    .slice(0, MOST_MISSES)

export function missesOf(worst: readonly Dot[], { width, height }: Size): Miss[] {
  const placed: Miss[] = []
  const isFree = (left: number, top: number) =>
    left >= 0 &&
    left + MISS.width <= width &&
    top >= 0 &&
    top + MISS.height <= height &&
    // Чужие точки не закрываем.
    !worst.some(
      ({ x, y }) => isNear(x * width - left, MISS.width) && isNear(y * height - top, MISS.height),
    ) &&
    placed.every((one) => Math.abs(one.left - left) >= MISS.width || Math.abs(one.top - top) >= MISS.height)
  for (const dot of worst) {
    const [x, y] = [dot.x * width, dot.y * height]
    const middle = fit(x, MISS.width / 2, width) - MISS.width / 2
    const beside = fit(y, MISS.height / 2, height) - MISS.height / 2
    const [above, below] = [y - MISS.height - 8, y + 8]
    // Наружу от середины: там линии меньше. Тесно: сбоку от точки.
    const spots = [
      ...(dot.y < 0.5 ? [above, below] : [below, above]).map((top) => ({ left: middle, top })),
      ...[x - MISS.width - 8, x + 8].map((left) => ({ left, top: beside })),
    ]
    const spot = spots.find(({ left, top }) => isFree(left, top))
    if (spot) placed.push({ dot, ...spot })
  }
  return placed
}
