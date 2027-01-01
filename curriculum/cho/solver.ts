// Точный перебор задачи на жизнь и смерть: можно ли снять группу и за сколько ходов.
//
// Ходят только внутри области вокруг группы. Всё, что за ней, принадлежит нападающему: выйти туда защита не может,
// поэтому область берём с запасом, см. area.ts. Камни, которые уже касаются этой пустоты, там дышат.
// Ко: отбить сразу может только master, и каждый раз он тратит угрозу. Сколько их у него, задают снаружи:
// по тому, со скольких угроз ход начинает работать, видно, чисто это, ко или трудное ко.
// Бесконечный повтор и сэки это жизнь.
import { type Color, coordsOf, type Point, pointAt } from '../../packages/go/src/index.ts'

const EMPTY = 0
const OUTSIDE = 3
/** Пусто, но за пределами боя. */
const FAR = 4
export type Side = 1 | 2
const STRIDE = 21
const ROWS = 15
const CELLS = STRIDE * ROWS
const AROUND = [1, -1, STRIDE, -STRIDE] as const
const NEVER = 99
/** Сколько положений помним. Степень двойки. */
const SLOTS = 1 << 20
/** Где ещё искать место, если своё занято. */
const PROBES = 4
export const PASS = -1
/** Угрозы не кончаются. */
export const MANY = 9

export const indexOf = (point: Point): number => {
  const [x, y] = coordsOf(point)
  return (y + 1) * STRIDE + x + 1
}
export const nameOf = (index: number): Point =>
  pointAt((index % STRIDE) - 1, Math.floor(index / STRIDE) - 1)
export const sideOf = (color: Color): Side => (color === 'B' ? 1 : 2)

export interface Task {
  black: readonly Point[]
  white: readonly Point[]
  /** Чью группу убивают. */
  target: Color
  /** Камни группы. */
  stones: readonly Point[]
  /** Куда можно ходить. */
  area: readonly Point[]
}

export interface Spot {
  cells: Int8Array
  /** Пункт, где только что взяли ко. */
  ko: number
  /** Сколько раз master ещё может отбить ко сразу. */
  threats: number
  low: number
  high: number
}

/** Таблица случайных чисел одинакова при каждом запуске. */
const [LOW, HIGH] = (() => {
  let seed = 20261229
  const next = () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return (t ^ (t >>> 14)) >>> 0
  }
  return [
    Int32Array.from({ length: CELLS * 4 }, next),
    Int32Array.from({ length: CELLS * 4 }, () => next() & 0xfffff),
  ]
})()

export class TooHard extends Error {}

export class Solver {
  readonly target: Side
  readonly attacker: Side
  readonly area: number[]
  readonly start: Spot
  readonly master: Side
  readonly stones: number[]
  /** Пункты по порядку: то, что недавно помогало, пробуем первым. */
  private readonly order: [number[], number[]]
  /** Память о положениях. Место занято чужим: старое забываем, потом посчитаем заново. */
  private readonly lows = new Int32Array(SLOTS)
  private readonly highs = new Int32Array(SLOTS)
  /** За сколько полуходов точно снимут и за сколько точно не снимут: два числа в одном. */
  private readonly known = new Uint16Array(SLOTS)
  /** Ход, который помог в прошлый раз. */
  private readonly best = new Int16Array(SLOTS)
  private readonly queue = new Int32Array(CELLS)
  private readonly seen = new Int32Array(CELLS)
  private readonly chain = new Int8Array(CELLS)
  private readonly room = new Int8Array(CELLS)
  private mark = 0
  private end = 0
  nodes = 0
  limit = Infinity

  constructor(task: Task, master: Color, threats: number) {
    this.master = sideOf(master)
    this.target = sideOf(task.target)
    this.attacker = (3 - this.target) as Side
    this.stones = task.stones.map(indexOf)
    this.area = task.area.map(indexOf)
    this.order = [[...this.area], [...this.area]]
    const cells = new Int8Array(CELLS).fill(OUTSIDE)
    for (let y = 1; y < ROWS - 1; y++) cells.fill(FAR, y * STRIDE + 1, y * STRIDE + 20)
    for (const at of this.area) cells[at] = EMPTY
    for (const point of task.black) cells[indexOf(point)] = 1
    for (const point of task.white) cells[indexOf(point)] = 2
    this.start = { cells, ko: PASS, threats, low: 0, high: 0 }
  }

  /** Отметки «здесь уже были». За четверть часа их число перестаёт влезать в Int32: начинаем заново. */
  private nextMark(): number {
    if (this.mark === 0x7fffffff) {
      this.seen.fill(0)
      this.mark = 0
    }
    return ++this.mark
  }

  /** Есть ли у цепочки дыхание. Нет: её камни лежат в очереди. */
  private breathes(cells: Int8Array, start: number): boolean {
    const { queue, seen } = this
    const side = cells[start]
    const mark = this.nextMark()
    let end = 1
    queue[0] = start
    seen[start] = mark
    for (let head = 0; head < end; head++)
      for (let k = 0; k < 4; k++) {
        const near = queue[head]! + AROUND[k]!
        const cell = cells[near]
        if (cell === EMPTY || cell === FAR) return true
        if (cell === side && seen[near] !== mark) {
          seen[near] = mark
          queue[end++] = near
        }
      }
    this.end = end
    return false
  }

  /** Рядом уже не бой. */
  isEdge(cells: Int8Array, at: number): boolean {
    return AROUND.some((step) => cells[at + step] === FAR)
  }

  /**
   * Ход по правилам. null: так нельзя. Сразу отбить ко может только тот, у кого угрозы.
   * walled: ход человека, а не перебора. Ему можно и на край области, но снаружи там сразу встают чужие камни.
   * open: то же, как на настоящей доске: снаружи камень дышит.
   */
  move(spot: Spot, at: number, side: Side, byHand?: 'walled' | 'open'): Spot | null {
    if (at === PASS) return { ...spot, ko: PASS }
    const isRetake = at === spot.ko
    if (spot.cells[at] !== EMPTY || (isRetake && (side !== this.master || !spot.threats))) return null
    const isOnEdge = side === this.target && this.isEdge(spot.cells, at)
    if (isOnEdge && !byHand) return null
    const cells = spot.cells.slice()
    cells[at] = side
    let low = spot.low ^ LOW[at * 4 + side]!
    let high = spot.high ^ HIGH[at * 4 + side]!
    if (isOnEdge && byHand === 'walled')
      for (const step of AROUND) {
        const near = at + step
        if (cells[near] !== FAR) continue
        cells[near] = this.attacker
        low ^= LOW[near * 4 + this.attacker]!
        high ^= HIGH[near * 4 + this.attacker]!
      }
    let taken = 0
    let gone = PASS
    for (let k = 0; k < 4; k++) {
      const near = at + AROUND[k]!
      if (cells[near] !== 3 - side || this.breathes(cells, near)) continue
      for (let q = 0; q < this.end; q++) {
        const stone = this.queue[q]!
        cells[stone] = EMPTY
        low ^= LOW[stone * 4 + 3 - side]!
        high ^= HIGH[stone * 4 + 3 - side]!
      }
      taken += this.end
      gone = near
    }
    if (!taken && !this.breathes(cells, at)) return null
    let ko = PASS
    if (taken === 1) {
      let free = 0
      let own = 0
      for (let k = 0; k < 4; k++) {
        const cell = cells[at + AROUND[k]!]
        if (cell === side) own++
        else if (cell === EMPTY || cell === FAR) free++
      }
      if (!own && free === 1) ko = gone
    }
    const threats = isRetake && spot.threats < MANY ? spot.threats - 1 : spot.threats
    return { cells, ko, threats, low, high }
  }

  /** Место положения в памяти. Нового там ещё нет: занимаем. */
  private slotOf({ ko, threats, low, high }: Spot, side: Side): number {
    // Клетки 0…9 лежат в рамке, их числа свободны.
    const at = Math.max(ko, 0) * 4 + 3
    const a = low ^ LOW[at]! ^ LOW[threats]! ^ (side === 1 ? 0 : 0x5bd1e995)
    // Ноль значит «пусто».
    const b = high ^ HIGH[at]! ^ HIGH[threats]! ^ (side === 1 ? 0x40000000 : 0x20000000)
    const { lows, highs } = this
    const home = (a ^ (a >>> 15)) & (SLOTS - 1)
    let free = -1
    for (let k = 0; k < PROBES; k++) {
      const slot = (home + k) & (SLOTS - 1)
      if (lows[slot] === a && highs[slot] === b) return slot
      if (free < 0 && !highs[slot]) free = slot
    }
    const slot = free < 0 ? (home + (this.nodes & (PROBES - 1))) & (SLOTS - 1) : free
    lows[slot] = a
    highs[slot] = b
    this.known[slot] = NEVER * 256
    this.best[slot] = PASS
    return slot
  }

  /** Сколько пунктов надо занять, чтобы снять всю группу, если ей не мешают. Ноль: уже сняли. NEVER: ушла. */
  private toFill(cells: Int8Array): number {
    const { queue, seen, target } = this
    const mark = this.nextMark()
    let count = 0
    let end = 0
    for (const stone of this.stones) {
      if (cells[stone] !== target || seen[stone] === mark) continue
      queue[end] = stone
      seen[stone] = mark
      for (let head = end++; head < end; head++)
        for (let k = 0; k < 4; k++) {
          const near = queue[head]! + AROUND[k]!
          if (seen[near] === mark) continue
          const cell = cells[near]
          // Соединились со своими снаружи: ушли.
          if (cell === FAR) return NEVER
          if (cell === EMPTY) {
            seen[near] = mark
            count++
          } else if (cell === target) {
            seen[near] = mark
            queue[end++] = near
          }
        }
    }
    return end ? Math.max(count, 1) : 0
  }

  /** Комнаты живой группы (Бенсон): пункты каждой. null: без ответов она может и погибнуть. */
  eyes(cells: Int8Array): number[][] | null {
    const { target, chain, room } = this
    chain.fill(-1)
    room.fill(0)
    const own: number[] = []
    let chains = 0
    for (const first of this.area) {
      if (cells[first] !== target || chain[first]! >= 0) continue
      if (chains === 31) return null
      const from = own.length
      own.push(first)
      chain[first] = chains
      for (let head = from; head < own.length; head++)
        for (let k = 0; k < 4; k++) {
          const near = own[head]! + AROUND[k]!
          if (cells[near] === target && chain[near]! < 0) {
            chain[near] = chains
            own.push(near)
          }
        }
      chains++
    }
    const rooms: { near: number; vital: number; points: number[] }[] = []
    for (const stone of own)
      for (let side = 0; side < 4; side++) {
        const from = stone + AROUND[side]!
        if (cells[from] === target || cells[from] === OUTSIDE || room[from]) continue
        const points = [from]
        room[from] = 1
        let isOpen = false
        let near = 0
        let vital = -1
        for (let head = 0; head < points.length && !isOpen; head++) {
          const at = points[head]!
          if (cells[at] === FAR) isOpen = true
          let touching = 0
          for (let k = 0; k < 4; k++) {
            const next = at + AROUND[k]!
            const cell = cells[next]
            if (cell === target) touching |= 1 << chain[next]!
            // Комната 2 уже признана открытой: соединились с ней, значит, открыта и эта.
            else if (cell !== OUTSIDE && room[next] === 2) isOpen = true
            else if (cell !== OUTSIDE && !room[next]) {
              room[next] = 1
              points.push(next)
            }
          }
          near |= touching
          if (cells[at] === EMPTY) vital &= touching
        }
        if (isOpen) for (const at of points) room[at] = 2
        else if (vital) rooms.push({ near, vital, points })
      }
    if (rooms.length < 2) return null
    let alive = (1 << chains) - 1
    let good = rooms
    for (;;) {
      let kept = 0
      for (let one = 0; one < chains; one++) {
        const bit = 1 << one
        if (alive & bit && good.filter(({ vital }) => vital & bit).length >= 2) kept |= bit
      }
      const left = good.filter(({ near }) => (near & ~kept) === 0)
      const isSettled = kept === alive && left.length === good.length
      alive = kept
      good = left
      if (isSettled) break
    }
    let bits = 0
    for (const at of this.stones) if (cells[at] === target) bits |= alive & (1 << chain[at]!)
    return bits ? good.filter(({ vital }) => vital & bits).map(({ points }) => points) : null
  }

  isTaken({ cells }: Spot): boolean {
    return !this.stones.some((at) => cells[at] === this.target)
  }

  /** Снимут ли группу за depth полуходов. */
  takes(spot: Spot, side: Side, limit: number): boolean {
    // Снимает всегда нападающий: лишний полуход ему ничего не даёт.
    const depth = (limit & 1) === (side === this.attacker ? 1 : 0) ? limit : limit - 1
    const fill = this.toFill(spot.cells)
    if (!fill) return true
    if ((side === this.attacker ? fill * 2 - 1 : fill * 2) > depth) return false
    const slot = this.slotOf(spot, side)
    const known = this.known[slot]!
    if (known >> 8 <= depth) return true
    if ((known & 255) >= depth) return false
    if (known === NEVER * 256 && this.eyes(spot.cells)) {
      this.known[slot] = NEVER * 256 + 255
      return false
    }
    if (++this.nodes > this.limit) throw new TooHard()
    const tried = this.best[slot]!
    const helped = side === this.attacker ? this.attack(spot, depth, tried) : this.defend(spot, depth, tried)
    const won = side === this.attacker ? helped !== null : helped === null
    // Пока считали, место могли занять: ищем его снова.
    const own = this.slotOf(spot, side)
    const fresh = this.known[own]!
    const [done, failed] = [fresh >> 8, fresh & 255]
    this.known[own] = won ? Math.min(done, depth) * 256 + failed : done * 256 + Math.max(failed, depth)
    if (helped !== null && helped !== PASS) this.best[own] = helped
    return won
  }

  /** Ход, которым за это время снимут. null: такого нет. */
  private attack(spot: Spot, depth: number, tried: number): number | null {
    const leads = (at: number) => {
      const next = this.move(spot, at, this.attacker)
      return !!next && this.takes(next, this.target, depth - 1)
    }
    // Пас нужен только затем, чтобы отбить ко следующим ходом.
    return this.tryAll(leads, 0, tried) ?? (spot.ko >= 0 && leads(PASS) ? PASS : null)
  }
  /** Ход защиты, после которого за это время не снимут. null: такого нет. */
  private defend(spot: Spot, depth: number, tried: number): number | null {
    const holds = (at: number) => {
      const next = this.move(spot, at, this.target)
      return !!next && !this.takes(next, this.attacker, depth - 1)
    }
    return this.tryAll(holds, 1, tried) ?? (holds(PASS) ? PASS : null)
  }

  private tryAll(works: (at: number) => boolean, who: 0 | 1, tried: number): number | null {
    if (tried !== PASS && works(tried)) return tried
    const order = this.order[who]
    for (const at of [...order]) {
      if (at === tried || !works(at)) continue
      const place = order.indexOf(at)
      if (place) {
        order[place] = order[place - 1]!
        order[place - 1] = at
      }
      return at
    }
    return null
  }

  /** За сколько полуходов снимут. null: не снимут. */
  distance(spot: Spot, side: Side, deepest: number): number | null {
    for (let depth = 0; depth <= deepest; depth++) if (this.takes(spot, side, depth)) return depth
    return null
  }
}
