// Какие приёмы встретились в партии и воспользовался ли ими человек.
// Правило для всех случаев: удача засчитывается сразу, а промах только тогда, когда он чего-то стоил:
// соперник снял цепочку, увёл её или разрезал. Ход в другое место, который ничем не кончился, не ошибка.
import type { Engine } from '@tropa/engine'
import { Board, type Color, type Grid, NOWHERE, otherSide, type Point, type Side, sideOf } from '@tropa/go'
import type { GameRecord } from '@tropa/protocol'
import { chainAt, type Chains, chainsOf, isCaught } from './chains.ts'
import { atariChances, type Chance, linkChances, snapbackChances } from './chances.ts'
import { bigGroupsAlive, hasHole } from './ending.ts'

export type Cases = Record<'atari' | 'snap' | 'link' | 'finish' | 'eyes', (0 | 1)[]>
export interface SpotRequest {
  size: number
  me: Color
  record: Pick<GameRecord, 'setup' | 'log'>
}
/** Старые записи хранят ход строкой: 'Bcd'. */
type LoggedMove = [Color, Point | null] | string

/** Уступает место экрану, когда работали дольше 6 мс. */
type Breathe = () => Promise<void>

/** Пустой ответ: запись не по правилам и ничего не доказывает. */
export async function spotCases(
  { size, me, record }: SpotRequest,
  engine: Engine,
  breathe: Breathe,
): Promise<Partial<Cases>> {
  const { b = [], w = [] } = record.setup ?? {}
  const board = Board.from({ size, black: b, white: w })
  const spotter = new Spotter(board.grid, sideOf(me))
  const log = (record.log as LoggedMove[]).map(([color, point, ...more]) => ({
    side: sideOf(color as Color),
    point: point ? board.indexOf([point, ...more].join('')) : NOWHERE,
  }))
  for (const { side, point } of log) {
    if (!spotter.play(side, point)) return {}
    await breathe()
  }
  const passed = log.length >= 2 && log.slice(-2).every(({ point }) => point === NOWHERE)
  if (passed) await spotter.finish(engine)
  return spotter.cases
}

class Spotter {
  readonly cases: Cases = { atari: [], snap: [], link: [], finish: [], eyes: [] }
  private readonly grid: Grid
  private readonly me: Side
  /** Что было на доске перед прошлым ходом человека и осталось без ответа. */
  private missed: Record<'atari' | 'snap' | 'link', Chance[]> = { atari: [], snap: [], link: [] }

  constructor(grid: Grid, me: Side) {
    this.grid = grid
    this.me = me
  }

  play(side: Side, point: number): boolean {
    return side === this.me ? this.ownMove(point) : this.foeMove(point)
  }

  private ownMove(point: number): boolean {
    const { grid, me, cases } = this
    const chains: Chains = chainsOf(grid)
    const atari = atariChances(grid, me, chains)
    const snap = snapbackChances(grid, me, chains)
    const link = linkChances(grid, me, chains)
    if (this.missed.snap.some((trap) => this.isRepaired(trap, snap))) cases.snap.push(0)
    const used = (chances: Chance[]) => chances.some(({ moves }) => moves.includes(point))
    const leftFrom = (kind: 'atari' | 'snap' | 'link', chances: Chance[]) => {
      if (used(chances)) cases[kind].push(1)
      return used(chances) ? [] : chances
    }
    const isBig = ({ size }: Chance) => size > 1
    this.missed = {
      atari: leftFrom('atari', atari).filter(isBig),
      snap: leftFrom('snap', snap),
      link: leftFrom('link', link).filter(isBig),
    }
    return grid.play(point, me) >= 0
  }

  /** Соперник успел починить место, куда можно было вбросить. */
  private isRepaired({ stone }: Chance, now: Chance[]): boolean {
    const { grid, me } = this
    const stands = grid.cells[stone] === otherSide(me)
    return stands && !now.some((trap) => trap.stone === stone) && !isCaught(grid, stone)
  }

  private foeMove(point: number): boolean {
    const { grid, me, cases, missed } = this
    if (grid.play(point, otherSide(me)) < 0) return false
    if (missed.atari.some((chance) => this.isLost(chance))) cases.atari.push(0)
    const cut = ({ moves, stone }: Chance) =>
      moves.includes(point) && grid.cells[stone] === me && chainAt(grid, stone).liberties.length === 1
    if (missed.link.some(cut)) cases.link.push(0)
    this.missed = { ...missed, atari: [], link: [] }
    return true
  }

  /** Чужую цепочку увели, свою сняли. */
  private isLost({ stone, foe }: Chance): boolean {
    const { grid, me } = this
    if (!foe) return grid.cells[stone] !== me
    const stands = grid.cells[stone] === otherSide(me)
    return stands && chainAt(grid, stone).liberties.length > 1 && !isCaught(grid, stone)
  }

  async finish(engine: Engine): Promise<void> {
    const { grid, me, cases } = this
    const { list } = chainsOf(grid)
    const stones = list.reduce((sum, chain) => sum + chain.stones.length, 0)
    if (stones < grid.size * 1.5) return
    const own = list.filter(({ side }) => side === me)
    const alive = await bigGroupsAlive(engine, grid, me, own)
    if (alive !== null) cases.eyes.push(alive ? 1 : 0)
    cases.finish.push((await hasHole(engine, grid, me, own)) ? 0 : 1)
  }
}
