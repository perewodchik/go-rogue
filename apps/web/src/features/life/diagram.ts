import type { Diagram, LifeProblem } from '@tropa/content'
import { coordsOf } from '@tropa/go'

export const diagramOf = ({ black, white, target }: LifeProblem): Diagram => ({
  ...{ text: '', size: 19, black, white, moves: [], labels: {}, marks: [...(target ?? [])] },
  part: true,
})

// Общий кадр карточек. Почти все позиции стоят в углу и вытянуты вширь: девять на семь хватает большинству,
// и камни на соседних карточках одного размера. Кому тесно, тот отходит дальше в той же пропорции.
const COLS = 9
const ROWS = 7
const LAST = 18
type Span = readonly [from: number, to: number]

/** Камни и линия вокруг. Край рядом: показываем и его. */
const around = (values: readonly number[]): Span => {
  const [from, to] = [Math.min(...values) - 1, Math.max(...values) + 1]
  return [from <= 1 ? 0 : from, to >= LAST - 1 ? LAST : to]
}
const widen = ([from, to]: Span, length: number): Span => {
  if (!from) return [0, length - 1]
  if (to === LAST) return [LAST + 1 - length, LAST]
  const start = Math.min(Math.max(0, from - Math.floor((length - (to - from + 1)) / 2)), LAST + 1 - length)
  return [start, start + length - 1]
}
export function cardOf(problem: LifeProblem): Diagram {
  const points = [...problem.black, ...problem.white].map(coordsOf)
  const [x, y] = [around(points.map(([x]) => x)), around(points.map(([, y]) => y))]
  const scale = Math.max(1, (x[1] - x[0] + 1) / COLS, (y[1] - y[0] + 1) / ROWS)
  const length = (least: number) => Math.min(LAST + 1, Math.ceil(least * scale))
  const [x0, x1] = widen(x, length(COLS))
  const [y0, y1] = widen(y, length(ROWS))
  return { ...diagramOf(problem), window: [x0, y0, x1, y1] }
}
