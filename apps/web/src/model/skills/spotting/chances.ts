// Что можно было сделать на доске: снять, спасти, вбросить, соединить.
import { type Grid, NOWHERE, otherSide, type Side } from '@tropa/go'
import {
  after,
  type Chain,
  chainAt,
  type Chains,
  escapes,
  isSafe,
  neighboursInAtari,
  savingMoves,
} from './chains.ts'

export interface Chance {
  /** Камень цепочки, о которой речь. */
  stone: number
  /** Сколько в ней камней. */
  size: number
  /** Ходы, которые решают дело. */
  moves: number[]
  /** Цепочка чужая. */
  foe: boolean
}

/** Атари: снять чужую цепочку или спасти свою. Сначала чужие, потом свои. */
export function atariChances(grid: Grid, me: Side, { list }: Chains): Chance[] {
  const inAtari = list.filter(({ liberties }) => liberties.length === 1)
  const take = inAtari.filter((chain) => chain.side !== me && isWorthTaking(grid, me, chain))
  const save = inAtari
    .filter((chain) => chain.side === me)
    .map((chain) => ({ chain, moves: savingMoves(grid, chain) }))
    .filter(({ moves }) => moves.length)
  return [
    ...take.map((chain) => chanceOf(chain, [chain.liberties[0]!], true)),
    ...save.map(({ chain, moves }) => chanceOf(chain, moves, false)),
  ]
}

const chanceOf = ({ stones }: Chain, moves: number[], foe: boolean): Chance => ({
  stone: stones[0]!,
  size: stones.length,
  moves,
  foe,
})

/** Взятие в ко сюда не относится, а один обречённый камень можно и не снимать. */
function isWorthTaking(grid: Grid, me: Side, { stones, liberties }: Chain): boolean {
  const next = after(grid, liberties[0]!, me)
  return !!next && next.ko === NOWHERE && (stones.length > 1 || escapes(grid, stones[0]!))
}

/** Обратный захват: у чужой цепочки два дыхания, вброс в одно из них ловит её при любом ответе. */
export function snapbackChances(grid: Grid, me: Side, { list }: Chains): Chance[] {
  const targets = list.filter(({ side, liberties }) => side !== me && liberties.length === 2)
  return targets.flatMap((chain) =>
    chain.liberties
      .filter((bait) => isSnapback(grid, me, chain, bait))
      .map((bait) => chanceOf(chain, [bait], true)),
  )
}

function isSnapback(grid: Grid, me: Side, target: Chain, bait: number): boolean {
  const other = target.liberties.find((liberty) => liberty !== bait)!
  const [stone] = target.stones as [number]
  const thrown = after(grid, bait, me)
  if (!thrown || thrown.captured[me]! > grid.captured[me]!) return false
  const lure = chainAt(thrown, bait)
  if (lure.liberties.length !== 1 || lure.liberties[0] !== other) return false
  // Соперник спасётся, сняв соседей.
  const neighbours = neighboursInAtari(thrown, chainAt(thrown, stone))
  if (neighbours.some(({ stones }) => !stones.includes(bait))) return false
  const taken = after(thrown, other, otherSide(me))
  if (!taken || taken.cells[bait]) return false
  const { stones, liberties } = chainAt(taken, other)
  const grew = stones.length >= 2 && stones.length > lure.stones.length && stones.includes(stone)
  return liberties.length === 1 && grew && !!after(taken, liberties[0]!, me)
}

/** Соединить: если в этот пункт сходит соперник, одна из двух цепочек окажется в атари. */
export function linkChances(grid: Grid, me: Side, chains: Chains): Chance[] {
  return grid
    .points()
    .filter((point) => !grid.cells[point])
    .flatMap((point) => linkAt(grid, me, chains, point) ?? [])
}

function linkAt(grid: Grid, me: Side, { at, list }: Chains, point: number): Chance | null {
  const near = grid.around.map((step) => point + step).filter((next) => grid.cells[next] === me)
  const own = [...new Set(near.map((next) => at[next]!))].map((index) => list[index]!)
  const thin = own.filter(({ liberties }) => liberties.length === 2)
  if (own.length < 2 || !thin.length) return null
  const foe = otherSide(me)
  const cut = after(grid, point, foe)
  if (!cut || cut.captured[foe]! > grid.captured[foe]!) return null
  // Разрезающий камень сам снимается.
  const { liberties } = chainAt(cut, point)
  if (liberties.length === 1 && after(cut, liberties[0]!, me)) return null
  const hurt = thin.filter(({ stones }) => chainAt(cut, stones[0]!).liberties.length === 1)
  const linked = after(grid, point, me)
  if (!hurt.length || !linked || !isSafe(linked, point)) return null
  const size = Math.max(...hurt.map(({ stones }) => stones.length))
  return { ...chanceOf(hurt[0]!, [point], false), size }
}
