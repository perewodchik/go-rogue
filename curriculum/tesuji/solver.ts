// Точный перебор для курса «Приёмы»: поймать камни, связать свои или спасти их.
//
// Нападающий добивается цели, защитник мешает. Перебираются все ходы обеих сторон в поле боя.
// Спорное ко считаем против ученика: соперник берёт ко сразу, ученику нельзя.
// Лестницу читаем отдельно и по всей доске: она бывает длиннее любого перебора.
import { type Grid, NOWHERE, type Side, WHITE, BLACK } from '../../packages/go/src/grid.ts'

export interface Task {
  grid: Grid
  /** Кто нападает: ловит или соединяет. */
  attacker: Side
  /** Чья победа считается честно, без ко. */
  learner: Side
  /** Камни защитника: снять хватит любой группы. */
  catches: readonly number[]
  /** Камни нападающего: стать одной группой. */
  join: readonly number[]
  /** Камни нападающего, которые нельзя отдать. */
  keep: readonly number[]
  /** Где идёт бой. */
  area: readonly number[]
  /** Сколько положений посмотреть, потом TooHard. Нет: до конца. */
  budget?: number
}
export class TooHard extends Error {}
export const other = (side: Side): Side => (side === BLACK ? WHITE : BLACK)

export class Solver {
  readonly task: Task
  readonly defender: Side
  private readonly known = new Map<string, boolean>()
  private spent = 0
  constructor(task: Task) {
    this.task = task
    this.defender = other(task.attacker)
  }

  private spend(): void {
    if (this.task.budget && ++this.spent > this.task.budget) throw new TooHard()
  }
  private near(grid: Grid, at: number): number[] {
    return grid.around.map((step) => at + step).filter((side) => grid.cells[side]! < 3)
  }
  isWon(grid: Grid): boolean {
    const { catches, join, attacker } = this.task
    if (catches.some((at) => grid.cells[at] !== this.defender)) return true
    if (join.length < 2 || join.some((at) => grid.cells[at] !== attacker)) return false
    const { stones } = grid.group(join[0]!)
    const own = new Set(stones)
    return join.every((at) => own.has(at))
  }
  isLost(grid: Grid): boolean {
    const { keep, join, attacker } = this.task
    return [...keep, ...join].some((at) => grid.cells[at] !== attacker)
  }

  /** Доска после хода. null: так ходить нельзя. */
  move(grid: Grid, at: number | null, side: Side): Grid | null {
    const next = grid.copy()
    if (at === null) {
      next.pass()
      return next
    }
    if (next.cells[at] !== 0) return null
    if (side !== this.task.learner) next.ko = NOWHERE
    if (at === next.ko) return null
    return next.play(at, side) < 0 ? null : next
  }

  /** Меньше ходов нападающему точно не хватит. */
  private least(grid: Grid): number {
    const { catches, join } = this.task
    const taking = catches.map((at) => grid.group(at).liberties.size)
    return Math.min(...taking, join.length > 1 ? this.gap(grid) : Infinity)
  }
  /** Сколько камней не хватает, чтобы соединиться: чужой камень надо снять, это тоже не меньше хода. */
  private gap(grid: Grid): number {
    const { join, attacker } = this.task
    const cost = new Map<number, number>([[join[0]!, 0]])
    let layer = [join[0]!]
    for (let price = 0; layer.length; price++) {
      const next: number[] = []
      // Сначала всё, куда можно дойти по своим камням даром.
      for (let i = 0; i < layer.length; i++) {
        const at = layer[i]!
        if (cost.get(at) !== price) continue
        if (at === join[1]) return Math.max(1, price)
        for (const step of grid.around) {
          const side = at + step
          const cell = grid.cells[side]!
          if (cell >= 3) continue
          const sum = cell === attacker ? price : price + 1
          if (sum >= (cost.get(side) ?? Infinity)) continue
          cost.set(side, sum)
          ;(sum === price ? layer : next).push(side)
        }
      }
      layer = next
    }
    return Infinity
  }

  /** Дыхания своих групп, которым грозит снятие: там соперник тоже может помешать. */
  private weak(grid: Grid, ats: readonly number[]): number[] {
    return ats.flatMap((at) => {
      if (grid.cells[at] !== this.task.attacker) return []
      const { liberties } = grid.group(at)
      return liberties.size <= 3 ? [...liberties] : []
    })
  }
  private readonly joined = new Map<string, Set<number> | null>()
  /**
   * Связь. Возвращает пункты, от которых зависит доказательство. null: не связаться.
   * Соперник, которому уже показали связь, мешает только в этих пунктах: ход мимо них ничего не меняет.
   */
  private joins(grid: Grid, side: Side, left: number): Set<number> | null {
    if (this.isWon(grid)) return new Set()
    if (left < 1 || this.isLost(grid) || this.gap(grid) > left) return null
    const key = `${String.fromCharCode(...grid.cells)}${grid.ko}/${side}/${left}`
    const seen = this.joined.get(key)
    if (seen !== undefined) return seen
    this.spend()
    const found = side === this.task.attacker ? this.link(grid, left) : this.hold(grid, left)
    this.joined.set(key, found)
    return found
  }
  private link(grid: Grid, left: number): Set<number> | null {
    for (const at of this.sorted(grid)) {
      const next = this.move(grid, at, this.task.attacker)
      const way = next && this.joins(next, this.defender, left - 1)
      if (way) return new Set([...way, at, ...this.weak(next, [at, ...this.task.join])])
    }
    return null
  }
  private hold(grid: Grid, left: number): Set<number> | null {
    const { attacker, join } = this.task
    const way = this.joins(this.move(grid, null, this.defender)!, attacker, left)
    if (!way) return null
    const all = new Set([...way, ...this.weak(grid, join)])
    for (const at of [...all]) {
      const next = this.move(grid, at, this.defender)
      if (!next) continue
      const other = this.joins(next, attacker, left)
      if (!other) return null
      for (const one of other) all.add(one)
    }
    return all
  }

  /** Поймать в лестнице: каждый ход атари, по всей доске. */
  private ladder(grid: Grid, target: number, left = 60): boolean {
    this.spend()
    const { attacker } = this.task
    const { liberties } = grid.group(target)
    if (liberties.size === 1) {
      const next = this.move(grid, [...liberties][0]!, attacker)
      return !!next && next.cells[target] !== this.defender
    }
    if (liberties.size !== 2 || left === 0) return false
    return [...liberties].some((at) => {
      const next = this.move(grid, at, attacker)
      return !!next && !this.isLost(next) && next.group(target).liberties.size === 1 && !this.escapes(next, target, left - 1)
    })
  }
  private escapes(grid: Grid, target: number, left: number): boolean {
    const own = grid.group(target)
    const ways = new Set(own.liberties)
    // Снять камень рядом тоже спасение.
    for (const stone of own.stones)
      for (const side of this.near(grid, stone))
        if (grid.cells[side] === this.task.attacker) {
          const { liberties } = grid.group(side)
          if (liberties.size === 1) ways.add([...liberties][0]!)
        }
    return [...ways].some((at) => {
      const next = this.move(grid, at, this.defender)
      if (!next) return false
      const { size } = next.group(target).liberties
      return size > 2 || (size === 2 && !this.ladder(next, target, left)) || this.isLost(next)
    })
  }

  /** Добьётся ли нападающий своего, если ему хватает left ходов. */
  wins(grid: Grid, side: Side, left: number): boolean {
    if (!this.task.catches.length) return !!this.joins(grid, side, left)
    if (this.isWon(grid)) return true
    if (this.isLost(grid)) return false
    const { attacker, area, catches } = this.task
    const isAttack = side === attacker
    if (left < 1) return false
    if (this.least(grid) > left && !catches.some((at) => grid.group(at).liberties.size <= 2)) return false
    const key = `${String.fromCharCode(...grid.cells)}${grid.ko}/${side}/${left}`
    const seen = this.known.get(key)
    if (seen !== undefined) return seen
    this.spend()
    let result: boolean
    if (isAttack) {
      result =
        catches.some((at) => this.ladder(grid, at)) ||
        this.sorted(grid).some((at) => {
          const next = this.move(grid, at, side)
          return !!next && this.wins(next, this.defender, left - 1)
        })
    } else {
      result =
        this.after(grid, null, left) && this.sorted(grid).every((at) => this.after(grid, at, left))
    }
    if (area.length) this.known.set(key, result)
    return result
  }
  /** Защитник сходил: выигрывает ли нападающий всё равно. */
  private after(grid: Grid, at: number | null, left: number): boolean {
    const next = this.move(grid, at, this.defender)
    return !next || this.wins(next, this.task.attacker, left)
  }

  /** Сначала дыхания тех, о ком спор. */
  sorted(grid: Grid): number[] {
    const { catches, join, keep, area } = this.task
    const first = new Set<number>()
    for (const at of [...catches, ...join, ...keep])
      if (grid.cells[at]) for (const free of grid.group(at).liberties) first.add(free)
    const inside = new Set(area)
    return [...[...first].filter((at) => inside.has(at)), ...area.filter((at) => !first.has(at))].filter(
      (at) => grid.cells[at] === 0,
    )
  }
}
