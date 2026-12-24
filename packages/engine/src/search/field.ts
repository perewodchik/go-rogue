// Быстрая доска для доигрываний. У каждой группы записаны сумма дыханий и сумма их квадратов,
// поэтому «осталось одно дыхание, и вот оно» видно сразу, без обхода камней.
import { EMPTY, type Grid, NOWHERE, otherSide, type Side } from '@tropa/go'

const OUTSIDE = 3

/** Что снял последний ход. Один на всех: читают его сразу. */
const taken = { count: 0, at: NOWHERE }

export class Field {
  readonly stride: number
  readonly around: readonly [number, number, number, number]
  readonly cells: Int8Array
  /** Пустые пункты лежат подряд в начале empties, place говорит, где чей. */
  readonly empties: Int16Array
  private readonly place: Int16Array
  /** Номер группы: один из её камней. Камни группы связаны в кольцо через next. */
  readonly group: Int16Array
  readonly next: Int16Array
  private readonly stones: Int16Array
  /** Дыхания группы: каждое посчитано столько раз, сколько камней его касается. */
  private readonly count: Int32Array
  private readonly sum: Int32Array
  private readonly squares: Int32Array
  private readonly bytes: Uint8Array
  free = 0
  ko = NOWHERE
  last = NOWHERE

  constructor(stride: number) {
    this.stride = stride
    this.around = [1, -1, stride, -stride]
    const all = stride * stride
    const buffer = new ArrayBuffer(all * 24)
    this.count = new Int32Array(buffer, 0, all)
    this.sum = new Int32Array(buffer, all * 4, all)
    this.squares = new Int32Array(buffer, all * 8, all)
    this.empties = new Int16Array(buffer, all * 12, all)
    this.place = new Int16Array(buffer, all * 14, all)
    this.group = new Int16Array(buffer, all * 16, all)
    this.next = new Int16Array(buffer, all * 18, all)
    this.stones = new Int16Array(buffer, all * 20, all)
    this.cells = new Int8Array(buffer, all * 22, all)
    this.bytes = new Uint8Array(buffer)
  }

  static from(grid: Grid): Field {
    const field = new Field(grid.stride)
    field.cells.fill(OUTSIDE)
    for (const at of grid.points()) field.empty(at)
    for (const at of grid.points()) if (grid.cells[at] !== EMPTY) field.put(at, grid.cells[at] as Side)
    field.ko = grid.ko
    field.last = grid.last
    return field
  }

  copyFrom(other: Field): void {
    this.bytes.set(other.bytes)
    this.free = other.free
    this.ko = other.ko
    this.last = other.last
  }

  /** Единственное дыхание группы, в которой стоит камень at, или NOWHERE. */
  lastLiberty(at: number): number {
    const group = this.group[at]!
    const count = this.count[group]!
    const sum = this.sum[group]!
    return count * this.squares[group]! === sum * sum ? sum / count : NOWHERE
  }

  isLegal(at: number, side: Side): boolean {
    if (at === this.ko) return false
    const { cells, around } = this
    for (let k = 0; k < 4; k++) {
      const near = at + around[k]!
      const cell = cells[near]!
      if (cell === EMPTY) return true
      if (cell !== OUTSIDE && (cell === side) === this.lastLiberty(near) < 0) return true
    }
    return false
  }

  /** Своя группа останется с одним дыханием и ничего при этом не снимет. */
  isDoomed(at: number, side: Side): boolean {
    const { cells, around, group } = this
    let count = 0
    let sum = 0
    let squares = 0
    let one = NOWHERE
    let two = NOWHERE
    let three = NOWHERE
    for (let k = 0; k < 4; k++) {
      const near = at + around[k]!
      const cell = cells[near]!
      if (cell === EMPTY) {
        count++
        sum += near
        squares += near * near
      } else if (cell === side) {
        const own = group[near]!
        count--
        sum -= at
        squares -= at * at
        if (own === one || own === two || own === three) continue
        three = two
        two = one
        one = own
        count += this.count[own]!
        sum += this.sum[own]!
        squares += this.squares[own]!
      } else if (cell !== OUTSIDE && this.lastLiberty(near) >= 0) return false
    }
    return count * squares === sum * sum
  }

  /** Ставит камень. Можно ли сюда ходить, проверяют заранее. */
  play(at: number, side: Side): void {
    const taken = this.put(at, side)
    const alone = this.next[at] === at && this.count[at] === 1
    this.ko = alone && taken.count === 1 ? taken.at : NOWHERE
    this.last = at
  }

  pass(): void {
    this.ko = NOWHERE
    this.last = NOWHERE
  }

  private put(at: number, side: Side): { count: number; at: number } {
    const { cells, around, group } = this
    this.fill(at)
    cells[at] = side
    group[at] = at
    this.next[at] = at
    this.stones[at] = 1
    this.count[at] = this.sum[at] = this.squares[at] = 0
    for (let k = 0; k < 4; k++) {
      const near = at + around[k]!
      const cell = cells[near]!
      if (cell === EMPTY) this.breathe(at, near, 1)
      else if (cell !== OUTSIDE) this.breathe(group[near]!, at, -1)
    }
    taken.count = 0
    const foe = otherSide(side)
    for (let k = 0; k < 4; k++) {
      const near = at + around[k]!
      if (cells[near] === side && group[near] !== group[at]) this.join(group[near]!, group[at]!)
      else if (cells[near] === foe && this.count[group[near]!] === 0) this.take(near)
    }
    return taken
  }

  private breathe(group: number, at: number, times: 1 | -1): void {
    this.count[group]! += times
    this.sum[group]! += times * at
    this.squares[group]! += times * at * at
  }

  private join(one: number, two: number): void {
    const { group, next, stones } = this
    const [big, small] = stones[one]! > stones[two]! ? [one, two] : [two, one]
    let at = small
    do {
      group[at] = big
      at = next[at]!
    } while (at !== small)
    // Кольца меняются хвостами и становятся одним.
    const tail = next[small]!
    next[small] = next[big]!
    next[big] = tail
    stones[big]! += stones[small]!
    this.count[big]! += this.count[small]!
    this.sum[big]! += this.sum[small]!
    this.squares[big]! += this.squares[small]!
  }

  private take(start: number): void {
    const { cells, around, group, next } = this
    let at = start
    do {
      this.empty(at)
      for (let k = 0; k < 4; k++) {
        const near = at + around[k]!
        if (cells[near] !== EMPTY && cells[near] !== OUTSIDE) this.breathe(group[near]!, at, 1)
      }
      taken.count++
      taken.at = at
      at = next[at]!
    } while (at !== start)
  }

  private empty(at: number): void {
    this.cells[at] = EMPTY
    this.empties[this.free] = at
    this.place[at] = this.free++
  }

  private fill(at: number): void {
    this.swap(this.place[at]!, --this.free)
  }

  /** Меняет местами два пункта в списке пустых. */
  swap(one: number, two: number): void {
    const { empties, place } = this
    const a = empties[one]!
    const b = empties[two]!
    empties[one] = b
    empties[two] = a
    place[b] = one
    place[a] = two
  }
}
