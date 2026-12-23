// Чем человек оставил доску, когда партия закончилась пасами.
import { BLACK, Board, colorOf, type Grid, otherSide, type Side } from '@tropa/go'
import type { Engine } from '@tropa/engine'
import { after, type Chain, isCaught } from './chains.ts'

const PLAYOUTS = 120
/** Насколько группа должна быть своей, чтобы считать её живой. */
const ALIVE = 0.35

/** Чья цепочка в конце: от −1 (соперника) до 1 (своя). */
type Fate = (chain: Chain) => number

async function fateOf(engine: Engine, grid: Grid, toMove: Side, me: Side): Promise<Fate> {
  // Порциями: на месте, без отдельного потока, страница не должна замирать.
  const portion = grid.size > 13 ? 3 : grid.size > 9 ? 6 : 15
  const rounds = Math.ceil(PLAYOUTS / portion)
  const board = new Board(grid.size, grid)
  const points = grid.points()
  const share = new Float32Array(grid.cells.length)
  for (let round = 0; round < rounds; round++) {
    const owner = await engine.ownership(board, colorOf(toMove)!, portion)
    points.forEach((point, i) => (share[point]! += owner[i]! / rounds))
  }
  const sign = me === BLACK ? 1 : -1
  return ({ stones }) => (stones.reduce((sum, stone) => sum + share[stone]!, 0) / stones.length) * sign
}

/** Все ли большие группы живы. null: больших групп нет. */
export async function bigGroupsAlive(engine: Engine, grid: Grid, me: Side, own: Chain[]) {
  const big = own.filter(({ stones }) => stones.length >= 6)
  if (!big.length) return null
  const mine = await fateOf(engine, grid, me, me)
  const theirs = await fateOf(engine, grid, otherSide(me), me)
  return big.every((chain) => (mine(chain) + theirs(chain)) / 2 > ALIVE)
}

/** Цепочку снимут, хотя один ход её спасал. Мёртвые камни, которым ход уже не помог бы, не в счёт. */
export async function hasHole(engine: Engine, grid: Grid, me: Side, own: Chain[]): Promise<boolean> {
  for (const chain of own) {
    const [stone] = chain.stones as [number]
    if (chain.stones.length < 3 || !isCaught(grid, stone)) continue
    for (const liberty of chain.liberties) {
      const saved = after(grid, liberty, me)
      if (!saved || isCaught(saved, stone)) continue
      if ((await fateOf(engine, saved, otherSide(me), me))(chain) > ALIVE) return true
    }
  }
  return false
}
