// Убирает с позиций из партий всё лишнее: node curriculum/tesuji/clean.ts [часть] [частей]
//
// Группу камней снимаем с доски, если после этого ход всё ещё нужен и верный первый ход тот же и один.
// Остаётся доска, на которой видно только спор. Итог в .work/tesuji-clean-<часть>.jsonl.
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs'
import { Board, type Color, coordsOf, type Point } from '../../packages/go/src/index.ts'
import { BLACK, type Side, WHITE } from '../../packages/go/src/grid.ts'
import type { Aim } from './judge.ts'
import type { Mined } from './mine.ts'
import { other, Solver, TooHard } from './solver.ts'

const SIZE = 19
const split = (text: string) => text.split(' ').filter(Boolean) as Point[]
export interface Stand {
  aim: Aim
  color: Color
  black: Point[]
  white: Point[]
  marks: Point[]
  deep: number
}
/** Верные первые ходы. null: ход не нужен или позицию не разобрать. */
export function firstsOf({ aim, color, black, white, marks, deep }: Stand, reach = 2, budget = 40_000): Point[] | null {
  const board = Board.from({ size: SIZE, black, white })
  const { grid } = board
  const me: Side = color === 'B' ? BLACK : WHITE
  const isAttack = aim === 'catch' || aim === 'join'
  const spots = marks.map((point) => board.indexOf(point))
  const seeds = spots.flatMap((at) => {
    const { stones, liberties } = grid.group(at)
    return [...stones, ...liberties].map((point) => grid.coords(point))
  })
  const area = grid.points().filter((at) => {
    const [x, y] = grid.coords(at)
    return seeds.some(([a, b]) => Math.max(Math.abs(a - x), Math.abs(b - y)) <= reach)
  })
  const isPair = aim === 'join' || aim === 'cut'
  const solver = new Solver({
    ...{ grid, attacker: isAttack ? me : other(me), learner: me, area, keep: [], budget },
    catches: isPair ? [] : spots,
    join: isPair ? spots : [],
  })
  const good = (at: typeof grid, side: Side, left: number) => solver.wins(at, side, left) === isAttack
  try {
    if (good(grid, other(me), deep)) return null
    return solver.sorted(grid).flatMap((at) => {
      const next = solver.move(grid, at, me)
      return next && good(next, other(me), isAttack ? deep - 1 : deep) ? [board.pointOf(at)!] : []
    })
  } catch (error) {
    if (error instanceof TooHard) return null
    throw error
  }
}

/** Камни группами: убирать по одному нельзя, развалится форма. */
function groupsOf(board: Board, stones: readonly Point[]): Point[][] {
  const seen = new Set<Point>()
  return stones.flatMap((point) => {
    if (seen.has(point)) return []
    const own = board.names(board.grid.group(board.indexOf(point)).stones)
    for (const one of own) seen.add(one)
    return [own]
  })
}

export function clean(stand: Stand, best: Point): Stand | null {
  const isSame = (own: Stand) => firstsOf(own, 1, 6000)?.join() === best
  const near = [best, ...stand.marks].map(coordsOf)
  const far = (point: Point) => {
    const [x, y] = coordsOf(point)
    return Math.min(...near.map(([a, b]) => Math.max(Math.abs(a - x), Math.abs(b - y))))
  }
  const board = Board.from({ size: SIZE, black: stand.black, white: stand.white })
  const groups = [...groupsOf(board, stand.black), ...groupsOf(board, stand.white)]
    .filter((own) => !own.some((point) => stand.marks.includes(point)))
    .sort((a, b) => Math.min(...b.map(far)) - Math.min(...a.map(far)))
  const without = (from: Stand, gone: readonly Point[]): Stand => {
    const out = new Set(gone)
    return { ...from, black: from.black.filter((own) => !out.has(own)), white: from.white.filter((own) => !out.has(own)) }
  }
  // Сначала всё дальнее разом, потом группы, потом камни по краям того, что осталось.
  let now = without(stand, [...stand.black, ...stand.white].filter((point) => far(point) > 6 && !stand.marks.includes(point)))
  if (!isSame(now)) now = stand
  if (!isSame(now)) return null
  for (const own of groups) {
    const next = without(now, own)
    if (isSame(next)) now = next
  }
  for (const point of [...now.black, ...now.white].sort((a, b) => far(b) - far(a))) {
    if (now.marks.includes(point) || far(point) < 2) continue
    const next = without(now, [point])
    if (isSame(next)) now = next
  }
  return now
}

if (process.argv[1] === import.meta.filename) {
  const [part = 0, parts = 1] = process.argv.slice(2).map(Number)
  const OUT = `.work/tesuji-clean-${part}.jsonl`
  writeFileSync(OUT, '')
  const seen = new Set<string>()
  const all = readFileSync('.work/tesuji.jsonl', 'utf8').split('\n').filter(Boolean).map((line) => JSON.parse(line) as Mined)
  const list = all.filter(({ game, aim, best, tags }) => {
    const key = `${game} ${aim} ${best}`
    return !tags.includes('прямо') && !seen.has(key) && seen.add(key)
  })
  for (const own of list.filter((_, i) => i % parts === part)) {
    const { aim, color, best, game, ply, tags } = own
    const found = split(own.marks)
    // Одной группы хватает одного камня.
    const marks = aim === 'join' || aim === 'cut' ? found : found.slice(0, 1)
    const stand: Stand = { aim, color, marks, black: split(own.black), white: split(own.white), deep: aim === 'join' || aim === 'catch' ? own.length : 3 }
    const ready = clean(stand, best)
    // Очищали быстро, а доказываем глубже и шире: связаться другим ходом нельзя и за четыре хода.
    if (ready && firstsOf({ ...ready, deep: 4 })?.join() === best) appendFileSync(OUT, `${JSON.stringify({ ...ready, best, game, ply, tags })}\n`)
  }
}
