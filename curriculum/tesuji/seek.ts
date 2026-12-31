// Ищет в партиях позиции на одну тему и сразу убирает лишние камни:
// node curriculum/tesuji/seek.ts <race|net|atari> <сколько партий> <с какой>
//
// race: две группы рядом, кто первым снимет. Соперник начнёт первым, и мы проиграем. Часть дыханий занимать рано.
// net: пару камней не поймать лестницей, а ходом не вплотную можно.
// atari: наш камень под ударом, но спасать его ошибка: другой ход решает больше.
import { appendFileSync, createReadStream } from 'node:fs'
import { createInterface } from 'node:readline'
import { createGunzip } from 'node:zlib'
import { Board, type Color, coordsOf, type Point } from '../../packages/go/src/index.ts'
import { BLACK, type Grid, type Side, WHITE } from '../../packages/go/src/grid.ts'
import { other, Solver, TooHard } from './solver.ts'

type Kind = 'race' | 'net' | 'atari'
const SIZE = 19
export interface Stand {
  color: Color
  black: Point[]
  white: Point[]
  /** Камень группы, которую ловим. */
  target: Point
  /** Наш камень: группа в гонке или камень под ударом. */
  mine?: Point
  deep: number
}
interface Verdict {
  goods: Point[]
}
const span = (a: Point, b: Point) => {
  const [[x, y], [i, j]] = [coordsOf(a), coordsOf(b)]
  return Math.max(Math.abs(x - i), Math.abs(y - j))
}
const boardOf = ({ black, white }: Stand) => Board.from({ size: SIZE, black, white })

/** Подходит ли доска теме и какие первые ходы верны. null: не подходит. */
export function judge(kind: Kind, stand: Stand, budget: number, reach: number, deep = stand.deep): Verdict | null {
  const board = boardOf(stand)
  const { grid } = board
  const me: Side = stand.color === 'B' ? BLACK : WHITE
  const at = board.indexOf(stand.target)
  if (grid.cells[at] !== other(me)) return null
  const target = grid.group(at)
  const names = (ats: Iterable<number>) => board.names([...ats])
  const mine = stand.mine === undefined ? null : grid.group(board.indexOf(stand.mine))
  if (kind === 'race' && (!mine || mine.liberties.size > 4 || target.liberties.size < 2 || !touches(grid, mine.stones, target.stones))) return null
  if (kind === 'atari' && mine?.liberties.size !== 1) return null
  if (kind === 'net' && target.liberties.size !== 2) return null
  const seeds = names([...target.stones, ...target.liberties, ...(kind === 'race' ? mine!.liberties : [])])
  const area = grid.points().filter((free) => seeds.some((seed) => span(seed, board.pointOf(free)!) <= reach))
  const solver = new Solver({ grid, attacker: me, learner: me, catches: [at], join: [], keep: [], area, budget })
  try {
    if (solver.wins(grid, me, 1) || solver.wins(grid, other(me), deep)) return null
    const goods = solver.sorted(grid).flatMap((free) => {
      const next = solver.move(grid, free, me)
      return next && solver.wins(next, other(me), deep - 1) ? [board.pointOf(free)!] : []
    })
    if (!goods.length) return null
    const own = names(target.liberties)
    // В гонке есть и неверные дыхания: иначе учить нечему.
    if (kind === 'race' && (own.every((free) => goods.includes(free)) || goods.length > 3)) return null
    if (kind === 'net' && (goods.length > 1 || own.includes(goods[0]!))) return null
    if (kind === 'atari' && (goods.length > 1 || goods[0] === names(mine!.liberties)[0])) return null
    return { goods }
  } catch (error) {
    if (error instanceof TooHard) return null
    throw error
  }
}
const touches = (grid: Grid, one: readonly number[], two: readonly number[]) => {
  const set = new Set(two)
  return one.some((at) => grid.around.some((step) => set.has(at + step)))
}

function clean(kind: Kind, stand: Stand, goods: Point[]): Stand {
  const key = goods.join()
  const isSame = (own: Stand) => judge(kind, own, 4000, 1)?.goods.join() === key
  const keep = [stand.target, ...(stand.mine ? [stand.mine] : [])]
  const near = [...goods, ...keep]
  const far = (point: Point) => Math.min(...near.map((one) => span(one, point)))
  const without = (from: Stand, gone: readonly Point[]): Stand => {
    const out = new Set(gone)
    return { ...from, black: from.black.filter((own) => !out.has(own)), white: from.white.filter((own) => !out.has(own)) }
  }
  let now = stand
  for (const limit of [7, 5, 4]) {
    const next = without(now, [...now.black, ...now.white].filter((own) => far(own) > limit))
    if (isSame(next)) now = next
  }
  const board = boardOf(now)
  const locked = new Set(keep.flatMap((point) => board.names(board.grid.group(board.indexOf(point)).stones)))
  const seen = new Set<Point>()
  for (const point of [...now.black, ...now.white].sort((a, b) => far(b) - far(a))) {
    if (locked.has(point) || seen.has(point)) continue
    const own = board.names(board.grid.group(board.indexOf(point)).stones)
    own.forEach((one) => seen.add(one))
    const next = without(now, own)
    if (isSame(next)) now = next
  }
  for (const point of [...now.black, ...now.white].sort((a, b) => far(b) - far(a))) {
    if (locked.has(point)) continue
    const next = without(now, [point])
    if (isSame(next)) now = next
  }
  return now
}

function groupsOf(board: Board, side: Side) {
  const { grid } = board
  const seen = new Set<number>()
  return grid.points().flatMap((at) => {
    if (grid.cells[at] !== side || seen.has(at)) return []
    const own = grid.group(at)
    own.stones.forEach((stone) => seen.add(stone))
    return [{ stones: own.stones, liberties: own.liberties }]
  })
}
function stands(kind: Kind, board: Board, color: Color): Stand[] {
  const me: Side = color === 'B' ? BLACK : WHITE
  const { black, white } = board.stones()
  const [ours, theirs] = [groupsOf(board, me), groupsOf(board, other(me))]
  const base = { color, black, white }
  const name = (at: number) => board.pointOf(at)!
  if (kind === 'net')
    return theirs
      .filter(({ stones, liberties }) => stones.length <= 3 && liberties.size === 2)
      .map(({ stones }) => ({ ...base, target: name(stones[0]!), deep: 3 }))
  return ours.flatMap((mine) =>
    theirs.flatMap((target) => {
      const isFit =
        kind === 'race'
          ? mine.stones.length >= 3 && target.stones.length >= 3 && mine.liberties.size <= 3 && target.liberties.size <= 3 && touches(board.grid, mine.stones, target.stones)
          : mine.liberties.size === 1 && target.stones.length > mine.stones.length && target.liberties.size <= 3 &&
            mine.stones.some((a) => target.stones.some((b) => span(name(a), name(b)) <= 2))
      return isFit ? [{ ...base, target: name(target.stones[0]!), mine: name(mine.stones[0]!), deep: Math.max(2, target.liberties.size + (kind === 'race' ? 0 : 0)) }] : []
    }),
  )
}

const [kind, count = '100', from = '0'] = process.argv.slice(2) as [Kind, string?, string?]
const OUT = `.work/seek-${kind}.jsonl`
const lines = createInterface({ input: createReadStream('.work/sources/jgdb-games.txt.gz').pipe(createGunzip()) })
let at = -1
for await (const line of lines) {
  at++
  if (at < Number(from)) continue
  if (at >= Number(from) + Number(count)) break
  const [game, sgf] = line.split('\t') as [string, string]
  const board = new Board(SIZE)
  const seen = new Set<string>()
  for (const [ply, [, color, point]] of [...sgf.matchAll(/;\s*([BW])\[([a-s]{0,2})\]/g)].entries()) {
    if (ply > 200) break
    if (ply >= 30 && ply % 3 === 0)
      for (const stand of stands(kind, board, color as Color)) {
        const found = judge(kind, stand, 1500, 1)
        const key = found && `${stand.target} ${found.goods.join()}`
        if (!found || seen.has(key!)) continue
        seen.add(key!)
        const ready = clean(kind, stand, found.goods)
        // Доказываем ещё раз: шире и на ход глубже.
        const sure = judge(kind, ready, 60_000, 2, ready.deep + 1)
        if (sure?.goods.join() !== found.goods.join()) continue
        const own = { ...ready, deep: ready.deep + 1, goods: found.goods, game, ply }
        appendFileSync(OUT, `${JSON.stringify(own)}\n`)
      }
    if (!board.play({ color: color as Color, point: (point || null) as Point | null }).ok) break
  }
}
console.log(`${kind}: партии ${from}–${at}`)
process.exit()
