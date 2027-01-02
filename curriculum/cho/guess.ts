// По одной позиции находит, чья группа в бою и чего добиваться. Ход чёрных, больше в задаче ничего не сказано.
import { coordsOf, type Point } from '../../packages/go/src/index.ts'
import { battlefield } from './area.ts'
import { type Goal, Judge } from './judge.ts'

export interface Setup {
  black: readonly Point[]
  white: readonly Point[]
}
export interface Rules {
  reach: number
  weak: number
}
export interface Guess {
  goal: Goal
  stones: Point[]
  area: Point[]
  empty: number
}
export const REACH: Rules = { reach: 3, weak: 0 }
/** Второй взгляд: слабые камни вокруг тоже могут снять. */
export const WIDE: Rules = { reach: 4, weak: 2 }
const SMALLEST = 3
/** Пустых пунктов в области больше: группа не окружена, перебор там утонет. */
const MOST_EMPTY = 26

/** Как считать камни одной группой: через пункт, наискосок или только вплотную. */
const JOINS = {
  loose: (dx: number, dy: number) => dx + dy <= 2,
  near: (dx: number, dy: number) => Math.max(dx, dy) <= 1,
  solid: (dx: number, dy: number) => dx + dy <= 1,
}
/** Камни одной стороны кучками. */
function clusters(stones: readonly Point[], join: keyof typeof JOINS): Point[][] {
  const left = new Set(stones)
  const found: Point[][] = []
  for (const first of stones) {
    if (!left.delete(first)) continue
    const own = [first]
    for (const at of own) {
      const [x, y] = coordsOf(at)
      for (const other of left) {
        const [i, j] = coordsOf(other)
        if (!JOINS[join](Math.abs(i - x), Math.abs(j - y))) continue
        left.delete(other)
        own.push(other)
      }
    }
    found.push(own.sort())
  }
  return found
}

/**
 * Чья группа может быть в бою. Теснее всех окружённая первой.
 * firsts: верный ход известен и должен попасть в область. smallest: камней в группе не меньше.
 * mostEmpty: пустых пунктов в области не больше.
 */
export function guesses({ black, white }: Setup, firsts?: readonly Point[], smallest = SMALLEST, mostEmpty = MOST_EMPTY): Guess[] {
  const taken = new Set([...black, ...white])
  // Ловят любой камень: сначала самая большая добыча.
  const isAny = smallest === 1
  const seen = new Set<string>()
  return (['kill', 'live'] as const)
    .flatMap((goal) => {
      const [target, own] = goal === 'kill' ? (['W', white] as const) : (['B', black] as const)
      const groups = (['loose', 'near', 'solid'] as const).flatMap((join) => clusters(own, join))
      return groups.flatMap((stones) => {
        const key = stones.join()
        if (stones.length < smallest || seen.has(key)) return []
        seen.add(key)
        const rules = { ...REACH, canStrike: goal === 'live' }
        const area = battlefield({ size: 19, black: [...black], white: [...white] }, target, stones, rules)
        const empty = area.filter((point) => !taken.has(point)).length
        return empty > mostEmpty || (firsts && !firsts.some((point) => area.includes(point)))
          ? []
          : [{ goal, stones, area, empty }]
      })
    })
    .sort((a, b) => (isAny ? 0 : a.empty - b.empty) || b.stones.length - a.stones.length)
}

function judgeOf({ goal, stones, area }: Guess, { black, white }: Setup, limit?: number): Judge {
  const target = goal === 'kill' ? 'W' : 'B'
  return new Judge({ goal, task: { black, white, target, stones, area }, limit, threats: 3 })
}
const after = (judge: Judge, point: Point | null): number => {
  const next = judge.move(judge.start, point, judge.me)
  return next ? judge.worth(next, judge.rival, 4) : 0
}

/** Быстрая примерка: ход чёрных решает, а без него хуже. */
export function isPlausible(guess: Guess, setup: Setup, firsts?: readonly Point[], limit?: number): boolean {
  const judge = judgeOf(guess, setup, limit)
  const passed = after(judge, null)
  if (passed === 4) return false
  const best = firsts
    ? Math.max(...firsts.map((point) => after(judge, point)))
    : judge.worth(judge.start, judge.me, 4)
  return best > passed
}

/** Верные первые ходы, если смотреть шире. Нашлось лучше прежнего: пусто. */
export function goodInWide({ goal, stones }: Guess, setup: Setup, worth: number, limit?: number): string {
  const { black, white } = setup
  const target = goal === 'kill' ? 'W' : 'B'
  const rules = { ...WIDE, canStrike: goal === 'live' }
  const area = battlefield({ size: 19, black: [...black], white: [...white] }, target, stones, rules)
  const judge = judgeOf({ goal, stones, area, empty: 0 }, setup, limit)
  const results = judge.points.map((point) => ({ point, worth: after(judge, point) }))
  if (results.some((own) => own.worth > worth)) return ''
  return results
    .flatMap((own) => (own.worth === worth ? [own.point] : []))
    .sort()
    .join()
}
