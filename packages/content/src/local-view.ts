// Уроки на 19×19, где речь об одном углу: доска остаётся большой, а видна только её четверть.
// Дальние камни в таких позициях стоят ради обстановки, на ответ они не влияют.
import { coordsOf, type Point } from '@tropa/go'
import type { Diagram, LessonStep, MoveText, SolveStep } from './types.ts'

type Window = NonNullable<Diagram['window']>
type Span = readonly [from: number, to: number]

/**
 * Где дальние камни ни при чём. Массив: только эти шаги, считая с нуля.
 * Сюда не входят лестницы, мойо, толщина, направление игры и всё, где в словах упомянута другая сторона.
 */
export const LOCAL: Record<string, true | readonly number[]> = {
  '3.17': true,
  '3.31': [3],
  '3.32': [2],
  '3.33': true,
  '3.34': true,
  '3.35': [1, 3],
  '3.36': true,
  '3.38': [0, 1, 2],
  '4.07': true,
  '4.08': true,
  '4.09': true,
  '4.10': true,
  '4.11': true,
  '4.12': true,
  '4.17': true,
  '4.19': true,
  '4.20': [0, 2],
  '5.02': true,
  '5.03': true,
  '5.07': true,
  '5.09': true,
  '5.10': true,
  '5.12': true,
  '5.14': true,
  '5.17': true,
  '5.18': true,
  '5.20': true,
  '5.21': [0, 2, 4],
  '5.23': true,
  '6.08': true,
  '6.09': [0, 5],
  '6.14': [0, 1, 2, 4],
  'задачи 1.17': true,
}
/** Четверть доски вместе со средними линиями: там стоит помощник на стороне. */
const SIDE = 10
/** Крупнее этого куска вырезать незачем: камни почти не вырастут. */
const LARGEST = 12
/** До края меньше стольких линий: кусок дотягиваем до него. */
const CLOSE = 3

/** Кусок, в котором видно всё, о чём шаг. Нет: нужна вся доска. */
export function localView(step: LessonStep, lesson: string, index: number): Window | undefined {
  const local = LOCAL[lesson]
  if (!local || (local !== true && !local.includes(index))) return undefined
  const { size, black, white } = step.position
  const stones = [...black, ...white]
  const played = playedIn(step)
  // Сначала с соседями пошире. Не помещаются: только с самыми близкими.
  for (const reach of [3, 2, 1]) {
    const seen = played.length ? withNeighbours(played, stones, reach) : largestGroup(stones, reach)
    const found = windowOver(seen, stones, size)
    if (found) return found
  }
  return undefined
}

/** Все линии задачи: верные и ошибочные. */
export const linesOf = ({ line, alternatives, wrong = [] }: SolveStep): MoveText[][] => [
  line,
  ...alternatives,
  ...wrong.map((known) => known.line),
]

/** Пункты, о которых говорит шаг: ходы, буквы, метки, мёртвые камни. */
function playedIn(step: LessonStep): Point[] {
  const { moves, labels, marks } = step.position
  const lines = step.kind === 'solve' ? linesOf(step) : step.kind === 'choice' ? [step.before] : []
  const points = [moves, ...lines].flat().map((move) => move.slice(1))
  const dead = step.kind === 'dead' ? step.dead : []
  return [...points.filter((point) => point !== '--'), ...Object.keys(labels), ...marks, ...dead]
}

function withNeighbours(from: readonly Point[], stones: readonly Point[], reach: number): Point[] {
  const seen = [...from]
  const rest = new Set(stones)
  // Список растёт, пока его обходят: сосед соседа тоже рядом.
  for (const point of seen) {
    const [x, y] = coordsOf(point)
    for (const stone of rest) {
      const [u, v] = coordsOf(stone)
      if (Math.max(Math.abs(u - x), Math.abs(v - y)) > reach) continue
      rest.delete(stone)
      seen.push(stone)
    }
  }
  return seen
}

/** Ходов нет: смотрим туда, где камней больше всего. */
function largestGroup(stones: readonly Point[], reach: number): Point[] {
  return stones
    .map((stone) => withNeighbours([stone], stones, reach))
    .reduce((best, group) => (group.length > best.length ? group : best), [])
}

function windowOver(seen: readonly Point[], stones: readonly Point[], size: number): Window | undefined {
  if (!seen.length) return undefined
  const last = size - 1
  const [across, down] = [needOf(seen, 0, last), needOf(seen, 1, last)]
  const side = Math.max(SIDE, across[1] - across[0], down[1] - down[0])
  if (side > LARGEST) return undefined
  const [x, y] = [place(across, side, last, stones, 0), place(down, side, last, stones, 1)]
  return x === undefined || y === undefined ? undefined : [x, y, x + side, y + side]
}

/** Пункты и линия вокруг них. Край рядом: показываем и его. */
function needOf(seen: readonly Point[], axis: 0 | 1, last: number): Span {
  const values = seen.map((point) => coordsOf(point)[axis])
  const [from, to] = [Math.min(...values) - 1, Math.max(...values) + 1]
  return [from < CLOSE ? 0 : from, to > last - CLOSE ? last : to]
}

/** С какой линии начать кусок. Угол доски должен быть виден, поэтому сначала пробуем края. */
function place(
  [from, to]: Span,
  side: number,
  last: number,
  stones: readonly Point[],
  axis: 0 | 1,
): number | undefined {
  const fits = (start: number) => start <= from && start + side >= to
  const count = (start: number) =>
    stones.map((stone) => coordsOf(stone)[axis]).filter((at) => at >= start && at <= start + side).length
  const edges = [0, last - side].filter(fits)
  if (edges.length) return edges.reduce((best, edge) => (count(edge) > count(best) ? edge : best))
  // Посередине стороны. Край, до которого не хватило пары линий, сбил бы с толку.
  const middle = Math.round((from + to - side) / 2)
  return middle >= CLOSE && middle + side <= last - CLOSE ? middle : undefined
}
