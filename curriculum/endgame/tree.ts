// Доигрывание: сколько теряет каждый ход ученика и чем ответит соперник. Ответ один, лучший.
import { BLACK, otherSide, type Point, type Side, type Color } from '../../packages/go/src/index.ts'
import { Area, gridOf, indexOn, type Move, pointOn } from './areas.ts'
import { outcome, priceOf } from './games.ts'
import type { Stones } from './kata.ts'
import type { Place } from './places.ts'

/** Ход без потерь: пункт, ответ соперника (пусто: пас) и следующий узел. Нет узла: считать больше нечего. */
export type Good = [point: Point, reply: Point | '', next: number | null]
export interface Node {
  good: Good[]
  /** Ходы с потерей: пункт и очки. */
  bad: [Point, number][]
  /** Сколько теряет ход в любое другое место: там всё решено. */
  other: number
}
interface Option extends Move {
  area: number
  /** Счёт всей доски после хода, с точки зрения ходящего. */
  value: number
}
const LIVE = 0.3

export class Table {
  readonly areas: Area[]
  /** Снятые камни: плюс у чёрных. */
  taken = 0
  private stones: Stones

  constructor(stones: Stones, places: readonly Pick<Place, 'points'>[], master: Side) {
    this.stones = stones
    const grid = gridOf(stones)
    this.areas = places.map(({ points }) => new Area(grid, points.map((point) => indexOn(grid, point)), master))
  }
  get isOver(): boolean {
    return this.areas.every(({ game }) => priceOf(game).heat < LIVE)
  }
  /** Счёт мест при лучшей игре, плюс у чёрных. */
  lead(side: Side): number {
    return outcome(this.areas.map(({ game }) => game), side === BLACK)
  }
  options(side: Side): Option[] {
    const sign = side === BLACK ? 1 : -1
    const games = this.areas.map(({ game }) => game)
    return this.areas
      .flatMap((area, at) => area.moves(side).map((move) => ({ ...move, area: at, value: sign * outcome(games.with(at, move.game), side !== BLACK) })))
      .toSorted((a, b) => b.value - a.value)
  }
  /** Сколько выйдет, если пропустить ход. */
  skip(side: Side): number {
    return (side === BLACK ? 1 : -1) * this.lead(otherSide(side))
  }
  nameOf(point: number): Point {
    return pointOn(gridOf(this.stones), point)
  }
  code(): string {
    return this.areas.map((area) => area.code()).join('/')
  }
}

/** Дерево доигрывания или null, если оно слишком большое либо спорит само с собой из-за ко. */
export function treeOf(stones: Stones, places: readonly Place[], first: Color, most = 400): Node[] | null {
  const me: Side = first === 'B' ? 1 : 2
  const foe = otherSide(me)
  const [table, twin] = [new Table(stones, places, 1), new Table(stones, places, 2)]
  const nodes: Node[] = []
  const known = new Map<string, number>()
  let isBroken = false
  const build = (): number => {
    const key = table.code()
    const old = known.get(key)
    if (old !== undefined) return old
    const at = nodes.push({ good: [], bad: [], other: 0 }) - 1
    known.set(key, at)
    if (nodes.length > most) isBroken = true
    const node = nodes[at]!
    const options = table.options(me)
    const others = new Map(twin.options(me).map(({ point, value }) => [point, value]))
    const best = Math.max(options[0]?.value ?? -Infinity, table.skip(me))
    node.other = best - table.skip(me) + 1
    if (!Number.isInteger(node.other)) isBroken = true
    for (const { point, value, area } of options) {
      if (isBroken) return at
      const loss = best - value
      // Половина очка: исход зависит от того, кто последним защитит границу. Такому не учим.
      if (!Number.isInteger(loss)) isBroken = true
      if (others.get(point) !== value) {
        // Цена хода зависит от ко. Плохой ход просто прячем среди прочих, с хорошим позиция не годится.
        if (loss === 0 || (others.get(point) ?? best) >= best) isBroken = true
        continue
      }
      if (loss > 0) {
        node.bad.push([table.nameOf(point), loss])
        continue
      }
      const saves = [table, twin].map((one) => one.areas.map((own) => own.save()))
      for (const one of [table, twin]) one.areas[area]!.advance(point, me)
      let reply: Point | '' = ''
      let next: number | null = null
      if (!table.isOver) {
        const replies = table.options(foe)
        const top = Math.max(replies[0]?.value ?? -Infinity, table.skip(foe))
        const fine = replies.filter((own) => own.value === top)
        // Из равных: сначала туда же, куда пошёл ученик, так понятнее.
        const pick = fine.find((own) => own.area === area) ?? fine.find((own) => priceOf(table.areas[own.area]!.game).heat >= LIVE) ?? fine[0]
        if (pick) {
          for (const one of [table, twin]) one.areas[pick.area]!.advance(pick.point, foe)
          reply = table.nameOf(pick.point)
        }
        next = table.isOver ? null : build()
      }
      ;[table, twin].forEach((one, k) => one.areas.forEach((own, i) => own.back(saves[k]![i]!)))
      node.good.push([table.nameOf(point), reply, next])
    }
    return at
  }
  build()
  return isBroken ? null : nodes
}
/** Сколько ходов ученика в самой длинной игре без потерь. */
export function depthOf(nodes: Node[], at = 0, seen = new Map<number, number>()): number {
  const known = seen.get(at)
  if (known !== undefined) return known
  seen.set(at, 1)
  const depth = 1 + Math.max(0, ...nodes[at]!.good.map(([, , next]) => (next === null ? 0 : depthOf(nodes, next, seen))))
  seen.set(at, depth)
  return depth
}
