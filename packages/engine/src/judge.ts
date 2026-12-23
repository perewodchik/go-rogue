// Чем кончится партия: много раз доигрываем случайно и смотрим, чьим оказывается каждый пункт.
import { BLACK, EMPTY, type Grid, NOWHERE, type Side, WHITE } from '@tropa/go'
import { playout } from './search/playout.ts'
import type { Random } from './types.ts'

/** Мера, ниже которой пункт считаем спорным, и мера, с которой группа мертва. */
const DISPUTED = 0.62
const DEAD = 0.35

/** Чей пункт в конце, от −1 (белые) до 1 (чёрные), по клеткам Grid. */
export function ownershipOf(grid: Grid, toMove: Side, playouts: number, random: Random): Float32Array {
  const sum = new Float32Array(grid.cells.length)
  const points = grid.points()
  for (let i = 0; i < playouts; i++) {
    const end = grid.copy()
    end.last = NOWHERE
    playout(end, toMove, random, null)
    for (const at of points) {
      const owner = ownerAtEnd(end, at)
      if (owner === BLACK) sum[at]!++
      else if (owner === WHITE) sum[at]!--
    }
  }
  return sum.map((value) => value / playouts)
}

function ownerAtEnd({ cells, around }: Grid, at: number): number {
  let owner = cells[at]!
  if (owner !== EMPTY) return owner
  for (const step of around) {
    const near = cells[at + step]!
    if (near === BLACK || near === WHITE) owner = near
  }
  return owner
}

export interface Judgement {
  dead: number[]
  black: number
  white: number
  open: number
  sure: boolean
}

/** Снимает мёртвых и считает площадь. */
export function judge(grid: Grid, toMove: Side, playouts: number, random: Random): Judgement {
  const owner = ownershipOf(grid, toMove, playouts, random)
  const dead = deadStones(grid, owner)
  const clean = grid.copy()
  for (const at of dead) clean.cells[at] = EMPTY
  const area = clean.area()
  const points = grid.points()
  // Спорными могут остаться ко и пара ничьих пунктов, играть дальше незачем.
  const open = points.filter((at) => Math.abs(owner[at]!) <= DISPUTED)
  return {
    dead,
    black: points.filter((at) => area[at] === BLACK).length,
    white: points.filter((at) => area[at] === WHITE).length,
    open: open.length,
    sure: open.length <= 3 && open.filter((at) => grid.cells[at] !== EMPTY).length <= 1,
  }
}

function deadStones(grid: Grid, owner: Float32Array): number[] {
  const dead: number[] = []
  const visited = new Set<number>()
  for (const at of grid.points()) {
    if (grid.cells[at] === EMPTY || visited.has(at)) continue
    const { stones } = grid.group(at)
    let sum = 0
    for (const stone of stones) {
      visited.add(stone)
      sum += owner[stone]!
    }
    const share = sum / stones.length
    if (grid.cells[at] === BLACK ? share < -DEAD : share > DEAD) dead.push(...stones)
  }
  return dead
}

/** Можно ли считать: исход одинаков, кто бы ни ходил следующим. */
export function isCalm(grid: Grid, playouts: number, random: Random): boolean {
  const limit = grid.size * 0.8
  const one = judge(grid, BLACK, playouts, random)
  if (one.open > limit) return false
  const two = judge(grid, WHITE, playouts, random)
  return two.open <= limit && one.dead.length === two.dead.length && Math.abs(one.black - two.black) <= 2
}
