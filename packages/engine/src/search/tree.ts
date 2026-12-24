// Дерево вариантов. Каждый проход спускается по лучшим ходам, доигрывает партию и запоминает исход.
import { EMPTY, type Grid, otherSide, type Side } from '@tropa/go'
import type { Random, Style } from '../types.ts'
import { Field } from './field.ts'
import { isEye, lead, playout } from './playout.ts'
import { appeal, isIdle } from './taste.ts'
import { wisePlayout } from './wise.ts'

export interface TreeNode {
  move: number
  visits: number
  wins: number
  /** То же, но считая и доигрывания, где этот ход сделали позже. */
  looseVisits: number
  looseWins: number
  children: TreeNode[] | null
}

export const newNode = (move: number, hope = 0): TreeNode => ({
  move,
  visits: 0,
  wins: 0,
  looseVisits: 12,
  looseWins: 12 * hope,
  children: null,
})

/** Заводит продолжения. На быстрой доске field законность хода видна сразу, без пробного хода. */
export function expand(node: TreeNode, grid: Grid, side: Side, style: Style, field?: Field): void {
  node.children = []
  const all = grid.points()
  const lively = all.filter((at) => !isIdle(grid, at))
  for (const at of lively.length ? lively : all) {
    if (grid.cells[at] !== EMPTY || at === grid.ko || isEye(grid, at, side)) continue
    if (field ? !field.isLegal(at, side) : grid.copy().play(at, side) < 0) continue
    const hope = 0.5 + Math.max(-0.4, Math.min(0.42, appeal(grid, at, side, style) * 0.07))
    node.children.push(newNode(at, hope))
  }
}

/** Насколько долго верить доигрываниям, где ход сделали позже. Разумным можно верить дольше. */
const TRUST = 400
const WISE_TRUST = 1500

/** Самый многообещающий ход: свои исходы, исходы из доигрываний и надбавка за неизученность. */
function mostPromising(node: TreeNode, { explore, wise }: Style): TreeNode {
  let best = node.children![0]!
  let bestValue = -1
  const patience = wise ? WISE_TRUST : TRUST
  const log = Math.log(node.visits + 1)
  for (const child of node.children!) {
    const { looseVisits, visits } = child
    const trust = looseVisits / (looseVisits + visits + (looseVisits * visits) / patience + 1e-6)
    const own = visits ? child.wins / visits : 0.5
    const value =
      (1 - trust) * own +
      trust * (child.looseWins / looseVisits) +
      explore * Math.sqrt(log / (visits + 1)) * 0.5
    if (value > bestValue) {
      bestValue = value
      best = child
    }
  }
  return best
}

interface Rules {
  komi: number
  style: Style
  random: Random
}

/** Спуск по дереву до листа. play делает ходы на доске того, кто спускается. */
function descend(root: TreeNode, toMove: Side, style: Style, play: (move: number, side: Side) => void) {
  const path = [root]
  let node = root
  let side = toMove
  while (node.children?.length) {
    node = mostPromising(node, style)
    play(node.move, side)
    path.push(node)
    side = otherSide(side)
  }
  return { path, node, side }
}

/** Один проход: спуск, новый лист, доигрывание, исход по всему пути. */
export function visit(root: TreeNode, start: Grid, toMove: Side, { komi, style, random }: Rules): void {
  const grid = start.copy()
  const firstBy = new Int8Array(grid.cells.length)
  const { path, node, side } = descend(root, toMove, style, (move, side) => {
    grid.play(move, side)
    firstBy[move] ||= side
  })
  if (node.visits > 1 && !node.children) expand(node, grid, side, style)
  playout(grid, side, random, firstBy)
  learn(path, toMove, lead(grid) - komi > 0 ? 1 : 2, firstBy)
}

/** То же на быстрой доске. Обычная доска нужна только новому листу, поэтому ходы на ней повторяются. */
export function wiseVisitor(root: TreeNode, start: Grid, toMove: Side, { komi, style, random }: Rules) {
  const origin = Field.from(start)
  const field = new Field(start.stride)
  return (): void => {
    field.copyFrom(origin)
    const firstBy = new Int8Array(start.cells.length)
    const { path, node, side } = descend(root, toMove, style, (move, side) => {
      field.play(move, side)
      firstBy[move] ||= side
    })
    if (node.visits > 1 && !node.children) expand(node, replay(start, path, toMove), side, style, field)
    wisePlayout(field, side, random, firstBy)
    learn(path, toMove, lead(field) - komi > 0 ? 1 : 2, firstBy)
  }
}

function replay(start: Grid, path: TreeNode[], toMove: Side): Grid {
  const grid = start.copy()
  path.slice(1).forEach(({ move }, k) => grid.play(move, k % 2 ? otherSide(toMove) : toMove))
  return grid
}

function learn(path: TreeNode[], toMove: Side, winner: Side, firstBy: Int8Array): void {
  let side = toMove
  path.forEach((node, depth) => {
    node.visits++
    if (depth && winner === otherSide(side)) node.wins++
    for (const child of node.children ?? []) {
      if (firstBy[child.move] !== side) continue
      child.looseVisits++
      if (winner === side) child.looseWins++
    }
    side = otherSide(side)
  })
}
