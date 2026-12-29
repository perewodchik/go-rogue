import { type Grid, NOWHERE, type Side } from '@tropa/go'
import { neuralThink } from '../neural/search.ts'
import type { Random, Style } from '../types.ts'
import { emptyCorner } from './taste.ts'
import { expand, newNode, type TreeNode, visit, wiseVisitor } from './tree.ts'

/** Откуда движок берёт случайность и время. Проверки подставляют свои. */
export interface Surroundings {
  random: Random
  now(): number
  /** Сколько миллисекунд думать подряд, прежде чем отдать поток другим. */
  slice: number
  breathe(): Promise<void>
}

export interface Thought {
  move: number
  win: number
  visits: number
  candidates: { move: number; visits: number; win: number }[]
}

const winRate = (node: TreeNode) => (node.visits ? node.wins / node.visits : 0.5)

export async function think(
  grid: Grid,
  side: Side,
  { komi, style, ms }: { komi: number; style: Style; ms: number },
  world: Surroundings,
  signal?: AbortSignal,
): Promise<Thought> {
  if (style.neural) return neuralThink(grid, side, { komi, style, ms }, world, signal)
  const { random, now, slice, breathe } = world
  const corner = emptyCorner(grid, side, random)
  if (corner >= 0)
    return { move: corner, win: 0.5, visits: 0, candidates: [{ move: corner, visits: 1, win: 0.5 }] }
  const root = newNode(NOWHERE)
  expand(root, grid, side, style)
  const rules = { komi, style, random }
  const look = style.wise ? wiseVisitor(root, grid, side, rules) : () => visit(root, grid, side, rules)
  const start = now()
  let rested = start
  while (root.visits < style.visits && now() - start < ms) {
    look()
    if (now() - rested <= slice) continue
    await breathe()
    signal?.throwIfAborted()
    rested = now()
  }
  return { ...choose(root.children!, style, random), visits: root.visits }
}

function choose(moves: TreeNode[], style: Style, random: Random): Omit<Thought, 'visits'> {
  if (!moves.length) return { move: NOWHERE, win: 0.5, candidates: [] }
  moves.sort((a, b) => b.visits - a.visits)
  const best = moves[0]!
  let pick = 0
  if (style.slack)
    while (pick < 3 && (moves[pick + 1]?.visits ?? 0) > best.visits * 0.35 && random() < style.slack) pick++
  return {
    move: moves[pick]!.move,
    win: winRate(best),
    candidates: moves
      .slice(0, 5)
      .map((node) => ({ move: node.move, visits: node.visits, win: winRate(node) })),
  }
}
