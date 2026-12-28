import { coordsOf, type Point } from '@tropa/go'

/** Какие пункты видны. Края включены. */
export interface View {
  size: number
  x0: number
  y0: number
  x1: number
  y1: number
}
export interface Cropped {
  size: number
  black: readonly Point[]
  white: readonly Point[]
  /** Ходы строкой 'Bcd'. */
  moves?: readonly string[]
  labels?: Readonly<Record<Point, string>>
  marks?: readonly Point[]
  /** Вырезка из большой доски: её края показывать нельзя. */
  fragment?: boolean
  /** Готовый кусок: слева, сверху, справа, снизу. */
  window?: readonly [x0: number, y0: number, x1: number, y1: number]
}
type Span = [from: number, to: number]

export const wholeBoard = (size: number): View => ({ size, x0: 0, y0: 0, x1: size - 1, y1: size - 1 })

/** Какую часть большой доски показать, чтобы позиция читалась крупно. */
export function crop(shown: Cropped): View {
  const { size, fragment, window } = shown
  if (window) {
    const [x0, y0, x1, y1] = window
    return { size, x0, y0, x1, y1 }
  }
  if (size <= 9 && !fragment) return wholeBoard(size)
  const points = [
    ...shown.black,
    ...shown.white,
    ...(shown.moves ?? []).map((move) => move.slice(1)),
    ...Object.keys(shown.labels ?? {}),
    ...(shown.marks ?? []),
  ].map(coordsOf)
  if (!points.length) return wholeBoard(size)
  const around = (axis: 0 | 1): Span => {
    const values = points.map((point) => point[axis])
    return [Math.min(...values) - 1, Math.max(...values) + 1]
  }
  const [x, y] = [around(0), around(1)]
  const side = Math.max(6, x[1] - x[0], y[1] - y[0])
  const fit = (span: Span) => (fragment ? insideEdges : toEdges)(grow(span, side), size)
  const [x0, x1] = fit(x)
  const [y0, y1] = fit(y)
  return { size, x0, y0, x1, y1 }
}

function grow([from, to]: Span, length: number): Span {
  while (to - from < length) {
    from--
    if (to - from < length) to++
  }
  return [from, to]
}

/** Край настоящий: рядом с ним показываем его целиком. */
function toEdges([from, to]: Span, size: number): Span {
  if (from < 0) {
    to -= from
    from = 0
  }
  if (to > size - 1) {
    from -= to - size + 1
    to = size - 1
  }
  from = Math.max(0, from)
  return [from <= 1 ? 0 : from, to >= size - 2 ? size - 1 : to]
}

function insideEdges([from, to]: Span, size: number): Span {
  if (from < 1) {
    to += 1 - from
    from = 1
  }
  if (to > size - 2) {
    from -= to - size + 2
    to = size - 2
  }
  return [Math.max(1, from), to]
}
