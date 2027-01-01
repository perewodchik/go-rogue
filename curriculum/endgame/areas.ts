// Раскладывает доску на места, где ещё не всё решено, и считает каждое до конца. Счёт по территории.
//
// Все камни, стоящие на доске, считаются живыми: это проверяет KataGo в check.ts. Место, окружённое живыми
// камнями одного цвета, его земля. В каждом месте ходят оба, в любом порядке и сколько угодно раз подряд.
// Ко: считаем дважды, сначала все ко выигрывают чёрные, потом белые. Ответы разные: место спорное, его не берём.
import { BLACK, type Color, coordsOf, EMPTY, Grid, type Point, pointAt, type Side, WHITE } from '../../packages/go/src/index.ts'
import { formOf, gameOf, numberOf, shift } from './games.ts'
import type { Stones } from './kata.ts'

export class TooBig extends Error {}
/** Сколько досок одного места перебираем. Проверка на расширенном месте поднимает предел. */
export const LIMIT = { boards: 12_000 }

export function gridOf({ size, black, white }: Stones): Grid {
  const grid = new Grid(size)
  for (const point of black) grid.cells[grid.index(...coordsOf(point))] = BLACK
  for (const point of white) grid.cells[grid.index(...coordsOf(point))] = WHITE
  return grid
}
export const pointOn = (grid: Grid, index: number): Point => pointAt(...grid.coords(index))
export const indexOn = (grid: Grid, point: Point): number => grid.index(...coordsOf(point))

/** Пустые пункты, от которых по пустым же не дальше reach шагов до камней обоих. */
function zoneOf(grid: Grid, reach: number): Set<number> {
  const { cells, around } = grid
  return new Set(
    grid.points().filter((start) => {
      if (cells[start]) return false
      let [near, now] = [0, [start]]
      const seen = new Set(now)
      for (let step = 0; step < reach; step++) {
        const next: number[] = []
        for (const at of now)
          for (const way of around) {
            const cell = cells[at + way]!
            if (cell === EMPTY && !seen.has(at + way)) {
              seen.add(at + way)
              next.push(at + way)
            } else if (cell <= 2) near |= cell
          }
        now = next
      }
      return near === 3
    }),
  )
}

/** Места по отдельности: пункты рядом или дыхания одной тесной группы решаются вместе. */
export function areasOf(grid: Grid, reach = 2): number[][] {
  const zone = zoneOf(grid, reach)
  const links: number[][] = []
  const seen = new Set<number>()
  for (const point of grid.points()) {
    if (!grid.cells[point] || seen.has(point)) continue
    const { stones, liberties } = grid.group(point)
    for (const stone of stones) seen.add(stone)
    // Группа с двумя дыханиями боится атари: её дыхания тоже часть места.
    if (liberties.size <= 2 && [...liberties].some((at) => zone.has(at))) {
      for (const at of liberties) zone.add(at)
      links.push([...liberties])
    }
  }
  const parent = new Map([...zone].map((point) => [point, point]))
  const root = (point: number): number => (parent.get(point) === point ? point : root(parent.get(point)!))
  const join = (a: number, b: number) => parent.set(root(a), root(b))
  for (const point of zone) for (const way of grid.around) if (zone.has(point + way)) join(point, point + way)
  for (const [first, ...rest] of links) for (const at of rest) join(first!, at)
  const areas = Map.groupBy([...zone], root)
  return [...areas.values()].map((area) => area.toSorted((a, b) => a - b))
}

export interface Move {
  point: number
  game: number
  /** Сколько камней снято. */
  taken: number
}
/** Последние посчитанные места: одну позицию спрашивают много раз подряд. */
const solved = new Map<string, Map<string, number>>()
const KEPT = 60

/** Одно место на доске. Доска общая, но меняется только внутри места. */
export class Area {
  readonly points: number[]
  hasKo = false
  private grid: Grid
  private known: Map<string, number>
  private path = new Set<string>()
  /** Кто выигрывает все ко. */
  private master: Side
  /** Камни, стоявшие сначала: живые. */
  private first: Int8Array
  /** Что меняется: место и камни рядом с ним, которые могут снять. */
  private cells: number[]

  constructor(grid: Grid, points: number[], master: Side) {
    this.grid = grid.copy()
    this.points = points
    this.master = master
    this.first = grid.cells.slice()
    const cells = new Set(points)
    for (const point of points)
      for (const way of grid.around) if (grid.cells[point + way] === BLACK || grid.cells[point + way] === WHITE) for (const stone of grid.group(point + way).stones) cells.add(stone)
    this.cells = [...cells]
    const key = `${master}:${points.join()}:${grid.cells.join('')}`
    this.known = solved.get(key) ?? new Map<string, number>()
    solved.delete(key)
    solved.set(key, this.known)
    if (solved.size > KEPT) solved.delete(solved.keys().next().value!)
  }

  /** Игра этого места, как оно стоит сейчас. */
  get game(): number {
    return this.solve()
  }
  moves(side: Side): Move[] {
    return this.playable().flatMap((point) => {
      const move = this.try(point, side)
      return move ? [move] : []
    })
  }
  advance(point: number, side: Side): number {
    const taken = this.grid.play(point, side)
    this.grid.ko = -1
    return taken
  }

  /** Запомнить доску, чтобы потом вернуться: back(save()). */
  save(): Int8Array {
    return this.grid.cells.slice()
  }
  back(cells: Int8Array): void {
    this.grid.cells.set(cells)
  }

  /** Как сейчас стоят камни места: одинаковые доски дают одинаковую строку. */
  code(): string {
    let text = ''
    for (const point of this.cells) text += this.grid.cells[point]
    return text
  }

  private try(point: number, side: Side): Move | null {
    const { grid } = this
    const before = grid.cells.slice()
    grid.ko = -1
    const here = this.code()
    const taken = grid.play(point, side)
    if (taken < 0) return null
    const isKo = grid.ko !== -1
    grid.ko = -1
    if (isKo) this.hasKo = true
    // Взять ко может только тот, кто выигрывает все ко: второй не отобьёт.
    const isBanned = (isKo && side !== this.master) || this.path.has(this.code())
    let game: number | undefined
    if (!isBanned) {
      const isFirst = !this.path.has(here)
      this.path.add(here)
      game = shift(this.solve(), side === BLACK ? taken : -taken)
      if (isFirst) this.path.delete(here)
    }
    grid.cells.set(before)
    return game === undefined ? null : { point, game, taken }
  }

  private solve(): number {
    const key = this.code()
    const known = this.known.get(key)
    if (known !== undefined) return known
    if (this.known.size > LIMIT.boards) throw new TooBig()
    const { isOver, sum } = this.look()
    let game: number
    if (isOver) game = numberOf(sum)
    else {
      const [left, right] = [this.moves(BLACK), this.moves(WHITE)]
      const games = (list: Move[], worse: number) => (list.length ? list.map((move) => move.game) : [numberOf(worse)])
      game = gameOf(games(left, sum - 1), games(right, sum + 1))
      const { number } = formOf(game)
      if (number !== undefined && !Number.isInteger(number)) game = numberOf(this.settle(number, left, right))
    }
    this.known.set(key, game)
    return game
  }

  /**
   * Дробь значит, что ходить не хочет никто. Пас бесплатный, поэтому счёт остаётся таким, каким его оставит тот,
   * чей ход безобиден: он идёт в ничей пункт, а не в свою землю.
   */
  private settle(number: number, left: Move[], right: Move[]): number {
    const [low, high] = [Math.floor(number), Math.ceil(number)]
    const isFree = (list: Move[], value: number) =>
      list.some((move) => formOf(move.game).number === value && !this.ownerOf(move.point))
    return isFree(right, high) && !isFree(left, low) ? high : low
  }
  /** Чья земля вокруг пустого пункта. 0: там стоят оба. */
  private ownerOf(start: number): number {
    const { grid } = this
    const region = [start]
    const seen = new Set(region)
    let touches = 0
    for (let k = 0; k < region.length; k++)
      for (const way of grid.around) {
        const next = region[k]! + way
        const cell = grid.cells[next]!
        if (cell === EMPTY && !seen.has(next)) {
          seen.add(next)
          region.push(next)
        } else if (cell === BLACK || cell === WHITE) touches |= cell
      }
    return touches === 3 ? 0 : touches
  }

  /** Пустые пункты места и те, что освободились. Свой глаз закрывать не запрещаем: это само обойдётся в очко. */
  private playable(): number[] {
    const { grid, first } = this
    const own = new Set(this.points.filter((point) => grid.cells[point] === EMPTY))
    for (const point of this.cells) {
      if (first[point] && grid.cells[point] === EMPTY) own.add(point)
      if (!grid.cells[point]) continue
      // Последнее дыхание, даже если оно за краем места.
      const { liberties } = grid.group(point)
      if (liberties.size === 1) for (const at of liberties) own.add(at)
    }
    return [...own]
  }

  /** Решено ли место и сколько в нём очков чёрных, если больше не ходить. */
  private look(): { isOver: boolean; sum: number } {
    const { grid, first } = this
    const { cells, around } = grid
    const firm = new Set<number>()
    let isTight = false
    const seen = new Set<number>()
    for (const point of this.cells) {
      if (!cells[point] || seen.has(point)) continue
      const { stones, liberties } = grid.group(point)
      const isFirm = stones.some((stone) => first[stone] === cells[stone])
      for (const stone of stones) {
        seen.add(stone)
        if (isFirm) firm.add(stone)
      }
      if (isFirm && liberties.size < 2) isTight = true
    }
    const inside = new Set(this.cells)
    let sum = 0
    let isOver = !isTight
    const visited = new Set<number>()
    for (const start of this.cells) {
      if (visited.has(start) || firm.has(start)) continue
      const region = [start]
      visited.add(start)
      let touches = 0
      for (let k = 0; k < region.length; k++)
        for (const way of around) {
          const next = region[k]! + way
          const cell = cells[next]!
          if (cell > 2 || visited.has(next)) continue
          if (firm.has(next) || (cell && !inside.has(next))) touches |= cell
          else if (inside.has(next)) {
            visited.add(next)
            region.push(next)
          } else {
            // Дальше своя земля одной из сторон: чья, видно по камням вокруг неё.
            visited.add(next)
            region.push(next)
          }
        }
      const mine = region.filter((point) => inside.has(point))
      if (touches === 3 || !touches) {
        // Ничьи пункты решены, если туда незачем ходить: ход ничего не меняет, и соседи не в атари.
        isOver = false
        continue
      }
      const foe = 3 - touches
      const gain = mine.reduce((all, point) => all + (cells[point] === EMPTY ? 1 : cells[point] === foe ? 2 : 0), 0)
      sum += touches === BLACK ? gain : -gain
    }
    return { isOver, sum }
  }
}
export const sideOfColor = (color: Color): Side => (color === 'B' ? BLACK : WHITE)
