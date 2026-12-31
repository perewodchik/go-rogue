// Позиции «Где ходить?» для приложения: node curriculum/where/build.ts
//
// Берёт отобранное из chosen.json и для каждого хода выбирает одну причину из измеренных.
// Причины нет: позиция не годится, и сборка останавливается. Ходы партии достаёт из базы.
import { createReadStream, readFileSync, writeFileSync } from 'node:fs'
import { createInterface } from 'node:readline'
import { createGunzip } from 'node:zlib'
import { Board, type Point } from '../../packages/go/src/index.ts'
import { gtpOf } from '../../packages/engine/check/katago.ts'

const OUT = 'apps/web/src/features/course/where/positions.json'
/** Почти равен лучшему: тоже верный. */
const GOOD = 1.2
interface Group {
  color: 'свои' | 'чужие'
  first: Point
  n: number
  best: number
  here: number
}
interface Facts {
  groups: Group[]
  parts: number[]
}
interface Found {
  game: string
  ply: number
  black: Point[]
  white: Point[]
  options: { point: Point; loss: number; pv: (Point | null)[]; facts?: Facts }[]
  away: { point: Point; cost: number; facts: Facts }
}
/** lost: наши камни скорее всего погибнут. weak: им станет трудно. free: чужие камни окрепнут. */
interface Fact {
  group?: { kind: 'lost' | 'weak' | 'free'; stones: string }
  /** В какой из девяти частей доски и сколько очков уходит сопернику. */
  area?: { part: number; points: number }
}

const name = (point: Point) => gtpOf(point, 19)
/** Что меняется на доске, если сходить не туда: чьи камни и где очки. */
function factOf({ groups, parts }: Facts, board: Board): Fact | null {
  const own = groups.filter(({ color, best, here }) => color === 'свои' && best >= 0.3 && here <= 0.3 && best - here >= 0.4)
  const foes = groups.filter(({ color, best, here }) => color === 'чужие' && best <= 0.35 && here - best >= 0.5)
  const weigh = (list: Group[]) => list.reduce((sum, { n, best, here }) => sum + n * Math.abs(best - here), 0)
  const list = weigh(foes) > weigh(own) ? foes : own
  const stones = list.flatMap(({ first }) => board.grid.group(board.indexOf(first)).stones.map((one) => name(board.pointOf(one)!)))
  const here = list.reduce((sum, { n, here }) => sum + n * here, 0) / list.reduce((sum, { n }) => sum + n, 0)
  const most = Math.max(...parts)
  const fact: Fact = {
    ...(list.length && { group: { kind: list === foes ? 'free' : here < -0.35 ? 'lost' : 'weak', stones: stones.join(' ') } }),
    ...(most >= 4 && { area: { part: parts.indexOf(most), points: most } }),
  }
  return Object.keys(fact).length ? fact : null
}

const chosen = JSON.parse(readFileSync('curriculum/where/chosen.json', 'utf8')) as Record<string, Found[]>
const wanted = new Set(Object.values(chosen).flat().map(({ game }) => game))
const games = new Map<string, string[]>()
for await (const line of createInterface({ input: createReadStream('.work/sources/jgdb-games.txt.gz').pipe(createGunzip()) })) {
  const [game, sgf] = line.split('\t') as [string, string]
  if (!wanted.has(game)) continue
  games.set(game, [...sgf.matchAll(/;\s*[BW]\[([a-s]{2})\]/g)].map(([, point]) => name(point as Point)))
  if (games.size === wanted.size) break
}
const missing: string[] = []
const sets = Object.fromEntries(
  Object.entries(chosen).map(([id, list]) => [
    `where-${id}`,
    list.map(({ game, ply, black, white, options, away }) => {
      const board = Board.from({ size: 19, black, white })
      const need = (facts: Facts, where: string) => {
        const fact = factOf(facts, board)
        if (!fact) missing.push(`${id} ${game}: ${where}`)
        return fact
      }
          return {
        game,
        setup: games.get(game)!.slice(0, ply).join(' '),
        answers: options.map((own) => {
          const isGood = own.loss <= GOOD
          const base = { point: name(own.point), loss: own.loss, ...(isGood && { isGood }) }
          // У лучшего хода причина в том, что будет, если уйти.
          if (own === options[0]) return { ...base, reply: name(away.point), fact: need(away.facts, 'уйти') }
          return isGood ? { ...base, best: name(options[0]!.point) } : { ...base, reply: name(own.pv[0]!), fact: need(own.facts!, name(own.point)) }
        }),
      }
    }),
  ]),
)
writeFileSync(OUT, `${JSON.stringify(sets)}\n`)
console.log(Object.entries(sets).map(([id, list]) => `${id} ${list.length}`).join(', '), missing.length ? `\nБез причины:\n${missing.join('\n')}` : '')
if (missing.length) process.exitCode = 1
