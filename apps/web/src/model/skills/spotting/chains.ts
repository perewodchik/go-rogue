// Цепочки камней и поимка: на этом стоят все поиски случаев в партии.
import { type Grid, otherSide, type Side } from '@tropa/go'

export interface Chain {
  side: Side
  stones: number[]
  liberties: number[]
}
export interface Chains {
  /** Номер цепочки в списке по клетке, −1 если камня нет. */
  at: Int16Array
  list: Chain[]
}

export function chainAt(grid: Grid, point: number): Chain {
  const { stones, liberties } = grid.group(point)
  return { side: grid.cells[point] as Side, stones, liberties: [...liberties] }
}

export function chainsOf(grid: Grid): Chains {
  const at = new Int16Array(grid.cells.length).fill(-1)
  const list: Chain[] = []
  for (const point of grid.points()) {
    if (!grid.cells[point] || at[point]! >= 0) continue
    const chain = chainAt(grid, point)
    for (const stone of chain.stones) at[stone] = list.length
    list.push(chain)
  }
  return { at, list }
}

/** Доска после хода или null, если так нельзя. */
export function after(grid: Grid, point: number, side: Side): Grid | null {
  const next = grid.copy()
  return next.play(point, side) < 0 ? null : next
}

/** Чужие соседи, которых можно снять следующим ходом. */
export function neighboursInAtari(grid: Grid, chain: Chain): Chain[] {
  const found = new Map<number, Chain>()
  for (const stone of chain.stones)
    for (const step of grid.around) {
      const next = stone + step
      if (grid.cells[next] !== otherSide(chain.side)) continue
      const neighbour = chainAt(grid, next)
      found.set(Math.min(...neighbour.stones), neighbour)
    }
  return [...found.values()].filter(({ liberties }) => liberties.length === 1)
}

/** Сколько ходов погони просматриваем. */
const budget = () => ({ left: 500 })

/** Поймают ли цепочку, если первым ходит охотник: один ход, лестница или погоня с непрерывными атари. */
export function isCaught(grid: Grid, point: number, steps = budget()): boolean {
  const { side, liberties } = chainAt(grid, point)
  if (liberties.length > 2 || steps.left-- < 0) return false
  const hunter = otherSide(side)
  if (liberties.length === 1) return !!after(grid, liberties[0]!, hunter)
  return liberties.some((liberty) => {
    const next = after(grid, liberty, hunter)
    return next && !escapes(next, point, steps)
  })
}

/** Уйдёт ли цепочка в атари, если ходит она. */
export function escapes(grid: Grid, point: number, steps = budget()): boolean {
  const chain = chainAt(grid, point)
  if (chain.liberties.length > 1 || steps.left-- < 0) return true
  return waysOut(grid, chain).some((move) => {
    const next = after(grid, move, chain.side)
    return !!next?.cells[point] && isSafe(next, point, steps)
  })
}

/** Продлить цепочку или снять соседа, который её держит. */
const waysOut = (grid: Grid, chain: Chain): number[] => [
  chain.liberties[0]!,
  ...neighboursInAtari(grid, chain).map((neighbour) => neighbour.liberties[0]!),
]

/** Больше двух дыханий, или два, но поймать всё равно не выйдет. */
export function isSafe(grid: Grid, point: number, steps = budget()): boolean {
  const { length } = chainAt(grid, point).liberties
  return length > 2 || (length === 2 && !isCaught(grid, point, steps))
}

/** Ходы, которые спасают цепочку в атари. */
export const savingMoves = (grid: Grid, chain: Chain): number[] =>
  [...new Set(waysOut(grid, chain))].filter((move) => {
    const next = after(grid, move, chain.side)
    return !!next && isSafe(next, chain.stones[0]!)
  })
