// Доска числами: быстрая основа для правил и движка. Экранам нужна Board, она говорит буквами и цветами.
// Вокруг доски рамка из клеток OUTSIDE, поэтому соседей можно смотреть без проверки края.
export const EMPTY = 0
export const BLACK = 1
export const WHITE = 2
const OUTSIDE = 3

export type Side = typeof BLACK | typeof WHITE
export const otherSide = (side: Side): Side => (3 - side) as Side

/** Код пункта, которого нет: пас, нет ко, нет последнего хода. */
export const NOWHERE = -1

// Рабочие массивы обхода группы. Они общие: обход короткий и никогда не прерывается.
const stack = new Int32Array(500)
const seen = new Int32Array(500)
let mark = 0
let stackEnd = 0
let foundLiberty = NOWHERE

/** Дыхание, которое последним нашёл grid.liberties. */
export const lastLiberty = (): number => foundLiberty

export class Grid {
  readonly size: number
  /** Длина строки вместе с рамкой. */
  readonly stride: number
  readonly around: readonly [number, number, number, number]
  cells: Int8Array
  ko = NOWHERE
  last = NOWHERE
  /** Последние пять ходов вместе с пасами: нейросети нужно знать, куда только что ходили. */
  recent: number[] = []
  /** Сколько камней снял каждый: captured[BLACK], captured[WHITE]. */
  captured = [0, 0, 0]
  passes = 0
  moves = 0

  constructor(size: number, cells?: Int8Array) {
    this.size = size
    this.stride = size + 2
    this.around = [1, -1, this.stride, -this.stride]
    this.cells = cells ?? emptyCells(size, this.stride)
  }

  index(x: number, y: number): number {
    return (y + 1) * this.stride + x + 1
  }

  coords(index: number): [x: number, y: number] {
    return [(index % this.stride) - 1, ((index / this.stride) | 0) - 1]
  }

  copy(): Grid {
    const copy = new Grid(this.size, this.cells.slice())
    copy.ko = this.ko
    copy.last = this.last
    copy.recent = this.recent.slice()
    copy.captured = this.captured.slice()
    copy.passes = this.passes
    copy.moves = this.moves
    return copy
  }

  /** Все пункты по строкам. */
  points(): number[] {
    const list: number[] = []
    for (let y = 0; y < this.size; y++) for (let x = 0; x < this.size; x++) list.push(this.index(x, y))
    return list
  }

  group(index: number): { stones: number[]; liberties: Set<number> } {
    const color = this.cells[index]
    const stones = [index]
    const visited = new Set(stones)
    const liberties = new Set<number>()
    for (let k = 0; k < stones.length; k++)
      for (const step of this.around) {
        const next = stones[k]! + step
        const cell = this.cells[next]
        if (cell === EMPTY) liberties.add(next)
        else if (cell === color && !visited.has(next)) {
          visited.add(next)
          stones.push(next)
        }
      }
    return { stones, liberties }
  }

  /** Сколько дыханий у группы, но не больше max. Без выделения памяти: на этом стоят доигрывания движка. */
  liberties(index: number, max: number): number {
    const { cells, around } = this
    const color = cells[index]
    let head = 0
    let end = 0
    let count = 0
    startMark()
    stack[end++] = index
    seen[index] = mark
    while (head < end) {
      const at = stack[head++]!
      for (let k = 0; k < 4; k++) {
        const next = at + around[k]!
        if (seen[next] === mark) continue
        const cell = cells[next]
        if (cell === EMPTY) {
          seen[next] = mark
          foundLiberty = next
          if (++count >= max) return count
        } else if (cell === color) {
          seen[next] = mark
          stack[end++] = next
        }
      }
    }
    stackEnd = end
    return count
  }

  pass(): void {
    this.ko = NOWHERE
    this.last = NOWHERE
    this.recent = [...this.recent.slice(-4), NOWHERE]
    this.passes++
    this.moves++
  }

  /** Возвращает, сколько камней снято, или −1, если так ходить нельзя. */
  play(index: number, side: Side): number {
    if (index < 0) {
      this.pass()
      return 0
    }
    const { cells } = this
    if (cells[index] !== EMPTY || index === this.ko) return -1
    cells[index] = side
    const { taken, at } = this.capture(index, side)
    if (!taken && this.liberties(index, 1) === 0) {
      cells[index] = EMPTY
      return -1
    }
    this.ko = taken === 1 && this.isKo(index, side) ? at : NOWHERE
    this.captured[side]! += taken
    this.last = index
    this.recent = [...this.recent.slice(-4), index]
    this.passes = 0
    this.moves++
    return taken
  }

  private capture(index: number, side: Side): { taken: number; at: number } {
    const { cells } = this
    let taken = 0
    let at = NOWHERE
    for (let k = 0; k < 4; k++) {
      const next = index + this.around[k]!
      if (cells[next] !== 3 - side || this.liberties(next, 1) > 0) continue
      for (let q = 0; q < stackEnd; q++) cells[stack[q]!] = EMPTY
      taken += stackEnd
      at = next
    }
    return { taken, at }
  }

  /** Ко: снявший камень стоит один и сам остался с одним дыханием. */
  private isKo(index: number, side: Side): boolean {
    for (let k = 0; k < 4; k++) if (this.cells[index + this.around[k]!] === side) return false
    return this.liberties(index, 2) === 1
  }

  /** Чья площадь, когда мёртвые уже сняты: BLACK, WHITE или EMPTY. */
  area(): Int8Array {
    const owner = new Int8Array(this.cells.length)
    const visited = new Set<number>()
    for (const point of this.points()) {
      if (this.cells[point]) {
        owner[point] = this.cells[point]!
        continue
      }
      if (visited.has(point)) continue
      const { region, touches } = this.emptyRegion(point)
      for (const at of region) {
        visited.add(at)
        if (touches === BLACK || touches === WHITE) owner[at] = touches
      }
    }
    return owner
  }

  /** Связная пустота и чьих камней она касается: сумма BLACK и WHITE. */
  emptyRegion(start: number): { region: number[]; touches: number } {
    const region = [start]
    const visited = new Set(region)
    let touches = 0
    for (let k = 0; k < region.length; k++)
      for (const step of this.around) {
        const next = region[k]! + step
        const cell = this.cells[next]!
        if (cell === EMPTY) {
          if (visited.has(next)) continue
          visited.add(next)
          region.push(next)
        } else if (cell !== OUTSIDE) touches |= cell
      }
    return { region, touches }
  }
}

function emptyCells(size: number, stride: number): Int8Array {
  const cells = new Int8Array(stride * stride).fill(OUTSIDE)
  for (let y = 1; y <= size; y++) cells.fill(EMPTY, y * stride + 1, y * stride + 1 + size)
  return cells
}

function startMark(): void {
  mark++
  if (mark <= 2e9) return
  seen.fill(0)
  mark = 1
}
