// Диаграммы учебника нарисованы картой: X чёрный, O белый, 1–9 ходы по очереди, a–h буквы, * точка.
// Подробно формат описан в curriculum/build-textbook.mjs.
import { type Board, type Color, otherColor, type Point, pointAt } from '@tropa/go'
import type { Diagram, MoveText } from '../src/types.ts'
import { type Report, verifyDiagram } from './verify.ts'

/** Что диаграмма обещает читателю: сборка проверяет это доской. */
interface Promises {
  takes?: Partial<Record<Color, number>>
  gone?: Point[]
  stays?: Point[]
  atari?: Point[]
  /** Дыхания после ходов и до них. */
  libs?: Record<Point, number>
  libs0?: Record<Point, number>
  status?: string
  rows?: string[]
  key?: [number, number][]
}
export interface MapDiagram {
  t: string
  n?: number
  at?: [number, number]
  map: string[]
  turn?: Color
  v?: MoveText[]
  on?: Record<Point, string>
  is?: Promises
}
type LifeStatus = (rows: string[]) => { name: string; kills: [number, number][] }
const { status } = (await import('../../../tools/life-status.mjs' as string)) as { status: LifeStatus }

export function readMap(source: MapDiagram, where: string, report: Report): Diagram {
  const rows = source.map.map((row) => row.trim().split(/\s+/))
  const width = rows[0]!.length
  const [left, top] = source.at ?? [0, 0]
  const size = source.n ?? Math.max(width, rows.length)
  if (!source.t) report(`${where}: нет подписи`)
  if (rows.some((row) => row.length !== width)) report(`${where}: строки карты разной длины`)
  if (left + width > size || top + rows.length > size) report(`${where}: карта не помещается на доске`)

  const diagram: Diagram = { text: source.t, size, black: [], white: [], moves: [], labels: {}, marks: [] }
  const numbered: Point[] = []
  rows.forEach((row, y) =>
    row.forEach((sign, x) => {
      const point = pointAt(left + x, top + y)
      if (sign === 'X') diagram.black.push(point)
      else if (sign === 'O') diagram.white.push(point)
      else if (/^[1-9]$/.test(sign)) numbered[Number(sign) - 1] = point
      else if (/^[a-h]$/.test(sign)) diagram.labels[point] = sign
      else if (sign === '*') diagram.marks.push(point)
      else if (sign !== '.') report(`${where}: непонятный знак ${sign}`)
    }),
  )
  diagram.moves = [...alternate(numbered, source.turn ?? 'B', where, report), ...(source.v ?? [])]
  Object.assign(diagram.labels, source.on)
  keepPromises(diagram, source.is ?? {}, where, report)
  return diagram
}

function alternate(points: Point[], first: Color, where: string, report: Report): MoveText[] {
  return Array.from(points, (point, i): MoveText => {
    if (!point) report(`${where}: нет хода ${i + 1}`)
    return `${i % 2 ? otherColor(first) : first}${point}`
  })
}

function keepPromises(diagram: Diagram, is: Promises, where: string, report: Report): void {
  const before = verifyDiagram(where, { ...diagram, moves: [] }, () => {})
  const after = verifyDiagram(where, diagram, report)
  expectLiberties(before, is.libs0, `${where}, до ходов`, report)
  expectLiberties(after, is.libs, `${where}, после ходов`, report)
  expectLiberties(after, Object.fromEntries((is.atari ?? []).map((point) => [point, 1])), where, report)
  for (const color of ['B', 'W'] as const) {
    const taken = after.capturedBy(color)
    if (is.takes && taken !== (is.takes[color] ?? 0))
      report(`${where}: ${color} снял ${taken}, обещано иначе`)
  }
  for (const point of is.gone ?? []) if (after.at(point)) report(`${where}: ${point} должен быть пуст`)
  for (const point of is.stays ?? []) if (!after.at(point)) report(`${where}: ${point} должен стоять`)
  if (is.status) expectStatus(is, where, report)
}

function expectLiberties(board: Board, want: Record<Point, number> = {}, where: string, report: Report) {
  for (const [point, count] of Object.entries(want)) {
    const have = board.at(point) ? board.liberties(point).length : 0
    if (have !== count) report(`${where}: у ${point} дыханий ${have}, обещано ${count}`)
  }
}

/** Жива группа или нет: полный перебор, а не слово автора. */
function expectStatus({ status: promised, rows, key }: Promises, where: string, report: Report): void {
  if (!rows) return report(`${where}: у status нужны rows`)
  const { name, kills } = status(rows)
  if (name !== promised) report(`${where}: статус «${name}», обещано «${promised}»`)
  const sorted = (points: [number, number][]) => points.map(String).sort().join(' ')
  if (key && sorted(key) !== sorted(kills))
    report(`${where}: убивает ${sorted(kills)}, обещано ${sorted(key)}`)
}
