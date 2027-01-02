// Решает позицию, о которой известно только «ход чёрных»: чья группа в бою, чего добиваются, где край боя.
//
// Догадок много, верная обычно одна, и за неверной можно просидеть всю ночь. Поэтому все догадки получают
// сначала понемногу, потом вшестеро больше, и так до конца. Предела нет: сколько ждать, решает тот, кто позвал.
import { type Move, type Point, replay } from '../../packages/go/src/index.ts'
import { battlefield } from './area.ts'
import { goodInWide, type Guess, guesses, isPlausible, type Setup, WIDE } from './guess.ts'
import { type Built, pack, type Packed, solve, type Source, type Tune } from './solve.ts'
import { TooHard } from './solver.ts'
import type { Answer } from './tree.ts'

export interface Ask {
  setup: Setup
  /** Ответ известен: один из этих ходов должен быть верным. */
  firsts?: readonly Point[]
  /** Камни, которые по мнению KataGo спасает или ловит первый ход: такие догадки пробуем раньше. */
  likely?: readonly Point[]
  /** Камней в группе не меньше. Одиночные камни и широкие области всё равно пробуем, но последними. */
  smallest?: number
  /** Куда записать, что уже выяснили: процесс могут остановить в любую минуту. */
  note?: (text: string) => void
}
export interface Solved {
  goal: Guess['goal']
  tune: Tune
  good: Point[]
  built: Built
}

const LIMITS = [1_500_000, 10_000_000, 60_000_000, 360_000_000, 2_000_000_000, 12_000_000_000]
const AREAS: Tune[] = [{}, { weak: 2 }, { reach: 4 }, { reach: 4, weak: 2 }]
const MOST_GOOD = 3
/** С такого запаса пробуем и одиночные камни: с целой группой, видимо, не выйдет. */
const RARE = 360_000_000
const MOST_EMPTY = 45
/** Догадка, которую KataGo не поддержал, столько позиций и стоит, не больше. */
const DOUBTFUL = 60_000_000

const nameOf = ({ goal, stones }: Guess) => `${goal} ${stones.length} ${stones[0]!}`

/** Та же догадка на широком поле: в узком бой мог не поместиться. */
function widen(guess: Guess, { black, white }: Setup): Guess {
  const target = guess.goal === 'kill' ? 'W' : 'B'
  const rules = { ...WIDE, canStrike: guess.goal === 'live' }
  return { ...guess, area: battlefield({ size: 19, black: [...black], white: [...white] }, target, guess.stones, rules) }
}

export function search({ setup, firsts, likely = [], smallest = 3, note = () => undefined }: Ask): Solved | string {
  const usual = guesses(setup, firsts, smallest)
  const names = new Set(usual.map(nameOf))
  const rare = guesses(setup, firsts, 1, MOST_EMPTY).filter((guess) => !names.has(nameOf(guess)))
  const isLikely = ({ stones }: Guess) => stones.some((point) => likely.includes(point))
  const byHint = (list: Guess[]) => [...list.filter(isLikely), ...list.filter((guess) => !isLikely(guess))]
  const spread = (list: Guess[]) => byHint(list).flatMap((guess) => AREAS.map((area) => ({ guess, area })))
  let left = spread(usual)
  let isRareIn = false
  const reasons: string[] = []
  const seen = new Map<Guess, boolean>()

  /** Ход решает, а без него хуже. Не вышло на узком поле: смотрим на широком. */
  const isReal = (guess: Guess, limit: number): boolean => {
    const known = seen.get(guess)
    if (known !== undefined) return known
    const found = isPlausible(guess, setup, firsts, limit) || isPlausible(widen(guess, setup), setup, firsts, limit)
    seen.set(guess, found)
    return found
  }

  for (const limit of LIMITS) {
    // Спасти один камень перебору легче, чем всю группу, но спрашивают обычно про группу.
    if (!isRareIn && (!left.length || limit >= RARE)) {
      left.push(...spread(rare))
      isRareIn = true
    }
    const hard: typeof left = []
    // Узкое поле не далось: широкое тем более не дастся.
    const stuck = new Set<Guess>()
    for (const one of left) {
      const { guess, area } = one
      const name = `${nameOf(guess)} ${JSON.stringify(area)}`
      if (stuck.has(guess)) {
        hard.push(one)
        continue
      }
      try {
        if (!isReal(guess, limit)) {
          if (area === AREAS[0]) reasons.push(`${nameOf(guess)}: не похоже`)
          continue
        }
        return check(setup, guess, area, limit, firsts)
      } catch (error) {
        if (error instanceof TooHard) {
          stuck.add(guess)
          if (limit < DOUBTFUL || !likely.length || isLikely(guess)) hard.push(one)
        }
        else {
          reasons.push(`${name}: ${(error as Error).message}`)
          note(reasons.at(-1)!)
        }
      }
    }
    left = hard
    if (!left.length && isRareIn) break
    if (!left.length) continue
    note(`${limit / 1e6} млн: трудных осталось ${left.length}, первая ${nameOf(left[0]!.guess)}`)
  }
  reasons.push(...left.map(({ guess, area }) => `${nameOf(guess)} ${JSON.stringify(area)}: трудно`))
  return reasons.join('; ') || 'никто не окружён'
}

function check(setup: Setup, guess: Guess, area: Tune, limit: number, firsts: Ask['firsts']): Solved {
  const { goal, stones } = guess
  const own = goal === 'kill' ? setup.white : setup.black
  const tune: Tune = { ...(stones.length !== own.length && { stones: stones.join(' ') }), ...area }
  const source: Source = { n: 0, goal, black: setup.black.join(' '), white: setup.white.join(' '), tune }
  const built = solve(source, limit)
  const good = Object.entries(built.turns[0]!.moves).flatMap(([move, { good }]) => (good ? [move] : [])).sort()
  if (good.length > MOST_GOOD || good.includes('else')) throw new Error(`верных ходов много: ${good.join()}`)
  if (firsts && !firsts.some((point) => good.includes(point))) throw new Error(`ответ другой: ${good.join()}`)
  const wide = goodInWide(guess, setup, built.worth, limit)
  if (wide !== good.join()) throw new Error(`неустойчиво: ${good.join()} и ${wide}`)
  const broken = brokenReply(source, pack(built))
  if (broken) throw new Error(`ответ невозможен: ${broken}`)
  return { goal, tune, good, built }
}

/** Ход мимо боя, на который записанный ответ белых на доске невозможен. То же проверяет tests/unit/life.test.ts. */
export function brokenReply({ black, white }: Source, { turns }: Packed): string | null {
  const setup = { size: 19, black: black.split(' '), white: white.split(' ') }
  const go = (moves: Move[], at: number): string | null => {
    const board = replay(setup, moves)
    const turn = turns[at] as Record<string, Answer>
    const listed = new Set(Object.keys(turn).flatMap((points) => points.split(' ')))
    const reply = Object.entries(turn).find(([points]) => points.split(' ').includes('else'))![1].reply
    for (const point of reply ? board.points() : []) {
      if (board.at(point) || listed.has(point) || board.refusal('B', point)) continue
      const after = board.copy()
      after.play({ color: 'B', point })
      if (after.refusal('W', reply!)) return [...moves.map((move) => move.point), point, reply].join(' ')
    }
    for (const [points, { good, next, reply }] of Object.entries(turn))
      for (const point of good && next !== undefined ? points.split(' ') : []) {
        const own = { color: 'B', point: point === 'else' ? null : point } as const
        const broken = go([...moves, own, { color: 'W', point: reply ?? null }], next!)
        if (broken) return broken
      }
    return null
  }
  return go([], 0)
}
