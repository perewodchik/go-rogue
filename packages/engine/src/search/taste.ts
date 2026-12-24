// Вкус соперника: к каким ходам он тянется до всякого перебора.
import { BLACK, EMPTY, type Grid, NOWHERE, type Side, WHITE } from '@tropa/go'
import type { Random, Style } from '../types.ts'

const edgeDistance = (size: number, x: number, y: number) => Math.min(x, y, size - 1 - x, size - 1 - y)
const diagonals = (grid: Grid, at: number) => [
  at - grid.stride - 1,
  at - grid.stride + 1,
  at + grid.stride - 1,
  at + grid.stride + 1,
]

export function appeal(grid: Grid, at: number, side: Side, style: Style): number {
  const { cells } = grid
  const foe = 3 - side
  let value = 0
  let own = 0
  let foes = 0
  for (const step of grid.around) {
    const near = at + step
    if (cells[near] === foe) {
      foes++
      const liberties = grid.liberties(near, 3)
      if (liberties === 1) value += 3
      if (liberties === 2) value += style.atari
    } else if (cells[near] === side) {
      own++
      if (grid.liberties(near, 2) === 1) value += 2
    }
  }
  let foesAslant = 0
  let ownAslant = 0
  for (const near of diagonals(grid, at)) {
    if (cells[near] === foe) foesAslant++
    if (cells[near] === side) ownAslant++
  }
  if (foes >= 2 || (foes && foesAslant)) value += style.cut
  if (own && ownAslant) value += style.solid
  if (ownAslant && foes) value += 0.5
  return value + edgeTaste(grid, at, own + foes > 0, foes > 0) + heightTaste(grid, at, style.height)
}

function edgeTaste(grid: Grid, at: number, touching: boolean, touchingFoe: boolean): number {
  const edge = edgeDistance(grid.size, ...grid.coords(at))
  let value = 0
  if (edge === 0 && !touching) value -= 3
  else if (edge === 1 && grid.moves < 12 && !touchingFoe) value -= 1
  if (edge >= 2 && grid.moves < 8) value += 0.8
  return value
}

/** Центр или углы: 0 в углу до третьей линии, height в самом центре. */
function heightTaste(grid: Grid, at: number, height = 0): number {
  const { size, moves } = grid
  if (!height || moves > size * 2) return 0
  const [x, y] = grid.coords(at)
  const inward = (Math.min(x, size - 1 - x) + Math.min(y, size - 1 - y)) / (size - 1)
  return height * Math.max(0, inward * 2 - 1)
}

/** В начале партии незачем ходить на край без камней рядом, а на большой доске и вдали от всех. */
export function isIdle(grid: Grid, at: number): boolean {
  const { size, cells, moves } = grid
  const wide = size > 9
  if (moves > (wide ? size * 6 : 14)) return false
  const near = [...grid.around.map((step) => at + step), ...diagonals(grid, at)]
  if (near.some((next) => cells[next] === BLACK || cells[next] === WHITE)) return false
  const edge = edgeDistance(size, ...grid.coords(at))
  return edge < (wide ? 2 : 1) || (wide && edge > 4 && moves < size * 2)
}

/** На 13×13 и 19×19 первыми занимают пустые углы: перебором этого не найти. */
export function emptyCorner(grid: Grid, side: Side, random: Random): number {
  const { size, cells, last } = grid
  if (size < 13 || grid.moves > size) return NOWHERE
  if (last >= 0 && grid.around.some((step) => cells[last + step] === side)) return NOWHERE
  const zone = size > 13 ? 7 : 5
  const at = (right: boolean, low: boolean, x: number, y: number) =>
    grid.index(right ? size - 1 - x : x, low ? size - 1 - y : y)
  const isFree = ([right, low]: readonly [boolean, boolean]) => {
    for (let y = 0; y < zone; y++)
      for (let x = 0; x < zone; x++) if (cells[at(right, low, x, y)] !== EMPTY) return false
    return true
  }
  const free = CORNERS.filter(isFree)
  if (!free.length) return NOWHERE
  const [right, low] = free[(random() * free.length) | 0]!
  const [x, y] = CORNER_MOVES[(random() * CORNER_MOVES.length) | 0]!
  return at(right, low, x, y)
}
const CORNERS = [
  [false, false],
  [true, false],
  [false, true],
  [true, true],
] as const
const CORNER_MOVES = [
  [3, 3],
  [3, 3],
  [2, 3],
  [3, 2],
] as const
