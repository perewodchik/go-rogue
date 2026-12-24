// Дерево вариантов. Каждый проход спускается по лучшим ходам, доигрывает партию и запоминает исход.
import { EMPTY, type Grid, otherSide, type Side } from '@tropa/go'
import type { Random, Style } from '../types.ts'
import { isEye, lead, playout } from './playout.ts'
import { appeal, isIdle } from './taste.ts'

export interface TreeNode {
  move: number
  visits: number
  wins: number
  /** То же, но считая и доигрывания, где этот ход сделали позже. */
  loose: { visits: number; wins: number }
  children: TreeNode[] | null
}

export const newNode = (move: number, hope = 0): TreeNode => ({
  move,
  visits: 0,
  wins: 0,
  loose: { visits: 12, wins: 12 * hope },
  children: null,
})

export function expand(node: TreeNode, grid: Grid, side: Side, style: Style): void {
  node.children = []
  const all = grid.points()
  const lively = all.filter((at) => !isIdle(grid, at))
  for (const at of lively.length ? lively : all) {
    if (grid.cells[at] !== EMPTY || at === grid.ko || isEye(grid, at, side)) continue
    if (grid.copy().play(at, side) < 0) continue
    const hope = 0.5 + Math.max(-0.4, Math.min(0.42, appeal(grid, at, side, style) * 0.07))
    node.children.push(newNode(at, hope))
  }
}

/** Самый многообещающий ход: свои исходы, исходы из доигрываний и надбавка за неизученность. */
function mostPromising(node: TreeNode, explore: number): TreeNode {
  let best = node.children![0]!
  let bestValue = -1
  const log = Math.log(node.visits + 1)
  for (const child of node.children!) {
    const { loose, visits } = child
    const trust = loose.visits / (loose.visits + visits + (loose.visits * visits) / 400 + 1e-6)
    const own = visits ? child.wins / visits : 0.5
    const value =
      (1 - trust) * own + trust * (loose.wins / loose.visits) + explore * Math.sqrt(log / (visits + 1)) * 0.5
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

/** Один проход: спуск, новый лист, доигрывание, исход по всему пути. */
export function visit(root: TreeNode, start: Grid, toMove: Side, { komi, style, random }: Rules): void {
  const grid = start.copy()
  const path = [root]
  const firstBy = new Int8Array(grid.cells.length)
  let node = root
  let side = toMove
  while (node.children?.length) {
    node = mostPromising(node, style.explore)
    grid.play(node.move, side)
    firstBy[node.move] ||= side
    path.push(node)
    side = otherSide(side)
  }
  if (node.visits > 1 && !node.children) expand(node, grid, side, style)
  playout(grid, side, random, firstBy)
  learn(path, toMove, lead(grid) - komi > 0 ? 1 : 2, firstBy)
}

function learn(path: TreeNode[], toMove: Side, winner: Side, firstBy: Int8Array): void {
  let side = toMove
  path.forEach((node, depth) => {
    node.visits++
    if (depth && winner === otherSide(side)) node.wins++
    for (const child of node.children ?? []) {
      if (firstBy[child.move] !== side) continue
      child.loose.visits++
      if (winner === side) child.loose.wins++
    }
    side = otherSide(side)
  })
}
