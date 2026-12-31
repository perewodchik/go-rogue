// Позиции курса «Атака и защита» для приложения: node curriculum/attack/build.ts
//
// Берёт отобранное из chosen.json. Причину ошибки выбирает из измеренных: чьи камни слабеют и где уходят очки.
// Причины нет: позиция не годится, и сборка останавливается. Ходы партии достаёт из базы.
import { createReadStream, readFileSync, writeFileSync } from 'node:fs'
import { createInterface } from 'node:readline'
import { createGunzip } from 'node:zlib'
import { Board, type Color, type Point } from '../../packages/go/src/index.ts'
import { gtpOf } from '../../packages/engine/check/katago.ts'

const OUT = 'apps/web/src/features/course/attack/positions.json'
interface Team {
  color: Color
  stones: Point[]
  alive: number
}
interface Facts {
  teams: { color: 'свои' | 'чужие'; stones: Point[]; best: number; here: number }[]
  parts: number[]
}
interface Found {
  theme: string
  game: string
  ply: number
  black: Point[]
  white: Point[]
  teams?: Team[]
  best?: Point
  pv?: (Point | null)[]
  target?: Team[]
  /** Для ходов, на которые ответят: камень группы, которой грозят. */
  mark?: Point
  options?: { point: Point; loss: number; due: number; pv: (Point | null)[]; facts?: Facts }[]
  away?: { point: Point; facts: Facts }
}
const name = (point: Point) => gtpOf(point, 19)
const names = (points: readonly (Point | null)[]) => points.flatMap((point) => (point ? [name(point)] : [])).join(' ')
function chainOf(point: Point, black: Point[], white: Point[]): Point[] {
  const board = Board.from({ size: 19, black, white })
  return board.grid.group(board.indexOf(point)).stones.map((one) => board.pointOf(one)!)
}
function factOf({ teams, parts }: Facts) {
  const own = teams.filter(({ color, best, here }) => color === 'свои' && best >= 0.25 && here <= 0.35 && best - here >= 0.35)
  const foes = teams.filter(({ color, best, here }) => color === 'чужие' && best <= 0.45 && here - best >= 0.35)
  const weigh = (list: Facts['teams']) => list.reduce((sum, { stones, best, here }) => sum + stones.length * Math.abs(best - here), 0)
  const list = weigh(foes) > weigh(own) ? foes : own
  const here = list.reduce((sum, one) => sum + one.stones.length * one.here, 0) / list.reduce((sum, { stones }) => sum + stones.length, 0)
  const most = Math.max(...parts)
  const fact = {
    ...(list.length && { group: { kind: list === foes ? 'free' : here < -0.35 ? 'lost' : 'weak', stones: names(list.flatMap(({ stones }) => stones)) } }),
    ...(most >= 4 && { area: { part: parts.indexOf(most), points: most } }),
  }
  return Object.keys(fact).length ? fact : null
}

const chosen = JSON.parse(readFileSync('curriculum/attack/chosen.json', 'utf8')) as Record<string, Found>
const wanted = new Set(Object.values(chosen).map(({ game }) => game))
const games = new Map<string, string[]>()
for await (const line of createInterface({ input: createReadStream('.work/sources/jgdb-games.txt.gz').pipe(createGunzip()) })) {
  const [game, sgf] = line.split('\t') as [string, string]
  if (!wanted.has(game)) continue
  games.set(game, [...sgf.matchAll(/;\s*[BW]\[([a-s]{2})\]/g)].map(([, point]) => name(point as Point)))
  if (games.size === wanted.size) break
}
const missing: string[] = []
const list = Object.fromEntries(
  Object.entries(chosen).map(([id, { theme, game, ply, black, white, teams, best, pv, target, mark, options, away }]) => {
    const base = { game, setup: games.get(game)!.slice(0, ply).join(' ') }
    if (teams) {
      const answers = teams.map(({ stones, alive }, i) => ({ point: name(stones[0]!), loss: 0, stones: names(stones), ...(!i && { isGood: true }), alive }))
      return [id, { ask: 'group', ...base, marks: names(teams[0]!.stones), answers: answers.map(({ alive: _, ...own }) => own), line: names(pv?.length ? pv : [best!]) }]
    }
    const [top] = options!
    const bad = options!.filter(({ loss }) => loss > 1.5)
    const known = bad.filter(({ facts }) => theme === 'force' || factOf(facts!))
    // Вариант без причины убираем, пока ошибок остаётся две.
    const kept = options!.filter((own) => own.loss <= 1.5 || known.length < 2 || known.includes(own))
    const answers = kept.map((own, i) => {
      const one = { point: name(own.point), loss: own.loss }
      if (theme === 'force') return { ...one, due: own.due, ...(!i && { isGood: true, reply: name(own.pv[0]!) }) }
      if (i && own.loss <= 1.5) return { ...one, isGood: true, best: name(top!.point) }
      const fact = factOf(i ? own.facts! : away!.facts)
      if (!fact) missing.push(`${id}: ${i ? name(own.point) : 'уйти'}`)
      return { ...one, ...(!i && { isGood: true }), reply: name(i ? own.pv[0]! : away!.point), fact }
    })
    return [id, { ask: theme === 'force' ? 'force' : 'move', ...base, marks: mark ? names(chainOf(mark, black, white)) : names((target ?? []).flatMap(({ stones }) => stones)), answers, line: names([top!.point, ...top!.pv]) }]
  }),
)
if (missing.length) throw new Error(`Без причины:\n${missing.join('\n')}`)
writeFileSync(OUT, `${JSON.stringify(list)}\n`)
console.log('Позиций:', Object.keys(list).length)
