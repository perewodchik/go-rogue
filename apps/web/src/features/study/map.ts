// Где на карте веток стоит каждый ход: партия идёт прямой строкой, варианты ложатся под ней.
import { pathTo, ROOT, type Tree, twigAt } from './tree.ts'

export interface Spot {
  id: number
  column: number
  row: number
  /** Откуда к нему ведёт линия. Нет у начальной позиции. */
  from: { id: number; column: number; row: number } | null
}
export interface TreeMap {
  spots: ReadonlyMap<number, Spot>
  columns: number
  rows: number
}

export function mapOf(tree: Tree): TreeMap {
  const spots = new Map<number, Spot>()
  /** До какого столбца занята каждая строка: ветка ложится туда, где свободно до самого конца. */
  const taken: Set<number>[] = []
  let columns = 1
  const lines: { id: number; column: number; from: Spot | null }[] = [{ id: ROOT, column: 0, from: null }]
  for (let line = lines.pop(); line; line = lines.pop()) {
    const ids = stem(tree, line.id)
    const { column, from } = line
    const isFree = (row: number) => ids.every((_, i) => !taken[row]?.has(column + i))
    let row = from ? from.row + 1 : 0
    while (!isFree(row)) row++
    const own = (taken[row] ??= new Set())
    // Место под линию, которая сворачивает к ветке: соседняя ветка к ней не прижмётся.
    if (from) own.add(from.column)
    let before = from
    ids.forEach((id, i) => {
      const spot: Spot = {
        ...{ id, column: column + i, row },
        from: before && { id: before.id, column: before.column, row: before.row },
      }
      own.add(spot.column)
      spots.set(id, spot)
      before = spot
    })
    columns = Math.max(columns, column + ids.length)
    // Сначала поздние развилки: короткие ветки в конце не раздвигают ранние.
    for (const id of ids) {
      const spot = spots.get(id)!
      for (const kid of twigAt(tree, id).kids.slice(1).reverse())
        lines.push({ id: kid, column: spot.column + 1, from: spot })
    }
  }
  const rows = Array.from(taken, (own) => own ?? new Set()).length
  return { spots, columns, rows }
}

/** Место хода на карте, свёрнутой в строки: шаги от левого верхнего угла. */
export interface Cell {
  spot: Spot
  /** У начала −1: оно стоит на полях. */
  x: number
  y: number
}
export interface Folded {
  cells: ReadonlyMap<number, Cell>
  /** Строки партии: с какого хода начинается и на какой высоте стоит. */
  lines: { first: number; y: number }[]
  height: number
}
/** Просвет между строками партии, если под ними лежат ветки. */
const AIR = 0.4

/** Длинная партия ложится строками по across ходов, как текст. Ветки стоят под своей строкой. */
export function fold({ spots }: TreeMap, across: number): Folded {
  const lineOf = ({ column }: Spot) => Math.max(0, Math.floor((column - 1) / across))
  const all = [...spots.values()]
  const count = Math.max(...all.map(lineOf)) + 1
  const used = Array.from({ length: count }, (_, line) =>
    [...new Set(all.filter((spot) => lineOf(spot) === line).map(({ row }) => row))].sort((a, b) => a - b),
  )
  const air = used.some((rows) => rows.length > 1) ? AIR : 0
  let height = 0
  const lines = used.map((rows, line) => {
    const y = height + (line ? air : 0)
    height = y + rows.length
    return { first: line * across + 1, y }
  })
  const cells = new Map(
    all.map((spot) => {
      const line = lineOf(spot)
      const x = spot.column ? (spot.column - 1) % across : -1
      return [spot.id, { spot, x, y: lines[line]!.y + used[line]!.indexOf(spot.row) }]
    }),
  )
  return { cells, lines, height }
}

/** Ход и всё, что идёт за ним без поворотов. */
function stem(tree: Tree, id: number): number[] {
  const ids = [id]
  for (let next = twigAt(tree, id).kids[0]; next !== undefined; next = twigAt(tree, next).kids[0])
    ids.push(next)
  return ids
}

/** Варианты на той же развилке, вместе с самим ходом. */
export const siblings = (tree: Tree, id: number): readonly number[] =>
  id === ROOT ? [ROOT] : twigAt(tree, twigAt(tree, id).parent).kids

/** Соседний вариант. На этом ходу развилки нет: ищем ближайшую позади. */
export function besideOf(tree: Tree, id: number, by: 1 | -1): number | null {
  for (const at of [...pathTo(tree, id)].reverse()) {
    const all = siblings(tree, at)
    const next = all[all.indexOf(at) + by]
    if (next !== undefined) return next
    if (all.length > 1) return null
  }
  return null
}
