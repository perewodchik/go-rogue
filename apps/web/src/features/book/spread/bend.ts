// Как лист отходит от книги: с нижнего угла и по диагонали, а страница у сгиба ещё лежит.
// Бумага гнётся конусом. Его вершина стоит на линии сгиба чуть ниже книги, и от неё веером идут клинья.
// Клинья не тянутся и не рвутся, поворачиваются только вокруг своих границ, поэтому это всё ещё бумага.
// Размеры в ширинах страницы: x от сгиба к краю, y вниз, z вверх от стола. Начало в вершине конуса.

export type Vector = readonly [x: number, y: number, z: number]
export type Matrix = readonly [Vector, Vector, Vector]

/** Клиньев на листе: при таком числе изгиб гладкий. */
export const WEDGES = 18
/** Насколько вершина ниже книги, в высотах страницы. Меньше: угол отходит острее. */
export const BELOW = 0.15
/** Насколько сгиб отстаёт от угла, в долях пути. Больше: бумага мягче. */
const LAG = 1.1

export interface Bend {
  wedges: { turn: Matrix; shade: number }[]
  /** Где нижний угол: 1 на прежнем месте, -1 перевёрнут. */
  corner: number
  /** Самая высокая точка листа. */
  top: number
}
const smooth = (t: number) => t * t * (3 - 2 * t)
const dot = (a: Vector, b: Vector) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export const moved = (turn: Matrix, point: Vector): Vector => [
  dot(turn[0], point),
  dot(turn[1], point),
  dot(turn[2], point),
]
function times(a: Matrix, b: Matrix): Matrix {
  const row = (i: 0 | 1 | 2): Vector => {
    const at = (j: 0 | 1 | 2) => a[i][0] * b[0][j] + a[i][1] * b[1][j] + a[i][2] * b[2][j]
    return [at(0), at(1), at(2)]
  }
  return [row(0), row(1), row(2)]
}
/** Поворот вокруг границы клина. from: её угол от линии сгиба. */
function around(from: number, by: number): Matrix {
  const [x, y, c, s] = [Math.sin(from), -Math.cos(from), Math.cos(by), Math.sin(by)]
  return [
    [c + x * x * (1 - c), x * y * (1 - c), y * s],
    [x * y * (1 - c), c + y * y * (1 - c), -x * s],
    [-y * s, x * s, c],
  ]
}
/** Угол, под которым из вершины виден нижний угол страницы: до него идут клинья. */
export const spanOf = (tall: number) => Math.atan(1 / (tall * BELOW))

/** Клин страницы многоугольником. tall: высота страницы. */
export function wedgeShape(i: number, tall: number, extra = 0): (readonly [x: number, y: number])[] {
  const low = -tall * BELOW
  const high = low - tall
  const span = spanOf(tall)
  const [near, far] = [(span * i) / WEDGES, Math.min(span, (span * (i + 1)) / WEDGES + extra)]
  const topRight = Math.atan(1 / -high)
  const out = (a: number) =>
    a <= topRight ? ([-high * Math.tan(a), high] as const) : ([1, -1 / Math.tan(a)] as const)
  const inner = (a: number) => [-low * Math.tan(a), low] as const
  const isCorner = near < topRight && far > topRight
  return [inner(near), out(near), ...(isCorner ? [[1, high] as const] : []), out(far), inner(far)]
}

/** part: доля пути от 0 до 1. */
export function bendAt(part: number, tall: number): Bend {
  const span = spanOf(tall)
  let turn: Matrix = [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ]
  let [was, top] = [0, 0]
  const wedges = Array.from({ length: WEDGES }, (_, i) => {
    const late = LAG * (1 - i / (WEDGES - 1))
    const angle = Math.PI * smooth(Math.max(0, Math.min(1, part * (1 + LAG) - late)))
    turn = times(turn, around((span * i) / WEDGES, angle - was))
    was = angle
    for (const [x, y] of wedgeShape(i, tall)) top = Math.max(top, moved(turn, [x, y, 0])[2])
    // Свет падает сверху: чем круче стоит бумага, тем она темнее.
    return { turn, shade: 1 - Math.abs(turn[2][2]) }
  })
  return { wedges, corner: moved(turn, [1, -tall * BELOW, 0])[0], top }
}

/** При какой доле пути угол листа стоит под мышью. corner: от 1 до -1. */
export function partFor(corner: number, tall: number): number {
  if (corner >= 1) return 0
  if (corner <= -1) return 1
  let [low, high] = [0, 1]
  for (let i = 0; i < 20; i++) {
    const middle = (low + high) / 2
    if (bendAt(middle, tall).corner > corner) low = middle
    else high = middle
  }
  return (low + high) / 2
}
