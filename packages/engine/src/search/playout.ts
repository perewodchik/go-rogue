// Доигрывание партии случайными ходами до конца. Порядок обращений к random менять нельзя:
// с одинаковым началом новый движок ходит как прототип.
import { BLACK, EMPTY, type Grid, lastLiberty, NOWHERE, otherSide, type Side, WHITE } from '@tropa/go'
import type { Random } from '../types.ts'

/** Что нужно знать о доске, чтобы увидеть глаз и посчитать площадь. */
type Ground = Pick<Grid, 'cells' | 'around' | 'stride'>

const OUTSIDE = 3
const empties = new Int32Array(400)

/** Свой глаз: туда случайные ходы не ставят. */
export function isEye(grid: Ground, at: number, side: Side): boolean {
  const { cells, around, stride } = grid
  for (let k = 0; k < 4; k++) {
    const cell = cells[at + around[k]!]
    if (cell !== side && cell !== OUTSIDE) return false
  }
  let foes = 0
  let edge = 0
  for (const near of [at - stride - 1, at - stride + 1, at + stride - 1, at + stride + 1]) {
    if (cells[near] === 3 - side) foes++
    else if (cells[near] === OUTSIDE) edge = 1
  }
  return foes + edge < 2
}

/** Доигрывает на месте. firstBy запоминает, кто первым сходил в каждый пункт. */
export function playout(grid: Grid, toMove: Side, random: Random, firstBy: Int8Array | null): void {
  let left = (grid.size * grid.size * 2.4) | 0
  let passes = 0
  let side = toMove
  while (left-- > 0 && passes < 2) {
    let move = urgentMove(grid, side, random)
    if (move >= 0 && grid.play(move, side) < 0) move = NOWHERE
    if (move < 0) move = randomMove(grid, side, random)
    if (move < 0) {
      grid.pass()
      passes++
    } else {
      passes = 0
      if (firstBy && !firstBy[move]) firstBy[move] = side
    }
    side = otherSide(side)
  }
}

/** Ответ рядом с последним ходом: съесть, что в атари, или спасти своё. */
function urgentMove(grid: Grid, side: Side, random: Random): number {
  const { cells, around, last } = grid
  if (last < 0) return NOWHERE
  const foe = 3 - side
  for (let k = 0; k < 4; k++) {
    const near = last + around[k]!
    if (cells[near] === foe && grid.liberties(near, 2) === 1 && random() < 0.9) return lastLiberty()
  }
  if (cells[last] === foe && grid.liberties(last, 2) === 1) return lastLiberty()
  for (let k = 0; k < 4; k++) {
    const near = last + around[k]!
    if (cells[near] !== side || grid.liberties(near, 2) !== 1 || random() >= 0.8) continue
    const escape = lastLiberty()
    cells[escape] = side
    const liberties = grid.liberties(escape, 2)
    cells[escape] = EMPTY
    if (liberties > 1) return escape
  }
  return NOWHERE
}

function randomMove(grid: Grid, side: Side, random: Random): number {
  const { cells, stride } = grid
  let count = 0
  for (let at = stride; at < cells.length - stride; at++) if (cells[at] === EMPTY) empties[count++] = at
  while (count) {
    const pick = (random() * count) | 0
    const at = empties[pick]!
    empties[pick] = empties[--count]!
    if (!isEye(grid, at, side) && grid.play(at, side) >= 0) return at
  }
  return NOWHERE
}

/** Разница площади в пользу чёрных на заполненной доске. */
export function lead(grid: Ground): number {
  const { cells, around, stride } = grid
  let sum = 0
  for (let at = stride; at < cells.length - stride; at++) {
    let owner = cells[at]!
    if (owner === EMPTY)
      for (let k = 0; k < 4; k++) {
        const near = cells[at + around[k]!]!
        if (near < OUTSIDE) owner |= near
      }
    if (owner === BLACK) sum++
    else if (owner === WHITE) sum--
  }
  return sum
}
