// Занятие «Ходы, на которые ответят»: node curriculum/attack/force.ts <сколько партий> <с какой>
//
// Ищет хороший ход, который соперник не может пропустить, и рядом похожие ходы, которые может. Цену пропуска меряем
// прямо: сопернику нельзя ходить ближе пяти линий от хода. Итог дописывает в .work/attack.jsonl с темой force.
import { appendFileSync, createReadStream } from 'node:fs'
import { createInterface } from 'node:readline'
import { createGunzip } from 'node:zlib'
import { Board, type Color, coordsOf, otherColor, type Point, pointAt } from '../../packages/go/src/index.ts'
import { MODEL, pointOf } from '../../packages/engine/check/katago.ts'
import { HUMAN } from '../../packages/engine/check/ogs/players.ts'
import { type Moves, start } from '../kata.ts'

const SIZE = 19
const PLIES = [40, 50, 60, 70, 80]
const strong = start(MODEL)
const human = start(HUMAN)
const count: Record<string, number> = {}
const note = (why: string) => void (count[why] = (count[why] ?? 0) + 1)
const tell = () => console.log(JSON.stringify(count))
setInterval(tell, 60_000).unref()
process.on('SIGTERM', () => {
  tell()
  process.exit()
})
const ALL = Array.from({ length: SIZE * SIZE }, (_, i) => pointAt(i % SIZE, Math.floor(i / SIZE)))
const far = (a: Point, b: Point) => {
  const [[x, y], [i, j]] = [coordsOf(a), coordsOf(b)]
  return Math.max(Math.abs(x - i), Math.abs(y - j))
}
const round = (n: number) => Math.round(n * 10) / 10

async function study(game: string, moves: Moves, ply: number): Promise<void> {
  const before = moves.slice(0, ply)
  const me = otherColor(before.at(-1)![0])
  const foe = otherColor(me)
  const sign = me === 'B' ? 1 : -1
  const board = new Board(SIZE)
  for (const [color, point] of before) if (!point || !board.play({ color, point }).ok) return
  const { black, white } = board.stones() as { black: Point[]; white: Point[] }
  const theirs = foe === 'B' ? black : white
  if ([...black, ...white].some((point) => board.grid.group(board.indexOf(point)).liberties.size < 2)) return note('атари')
  const [root, liked, pass] = await Promise.all([strong(before, 1), human(before, 1, 'rank_12k'), strong([...before, [me, null]], 1)])
  if (Math.abs(root.lead) > 15) return note('счёт')
  /** Сколько сейчас стоит обычный ход. */
  const usual = sign * (root.lead - pass.lead)
  // Все варианты похожи на угрозу: стоят у чужих камней.
  const near = ALL.map((point, i) => ({ point, share: liked.policy[i]! + root.policy[i]! }))
    .filter(({ point, share }) => share > 0.004 && theirs.some((stone) => far(stone, point) <= 2))
    .sort((a, b) => b.share - a.share)
    .slice(0, 14)
  if (near.length < 4) return note('мало вариантов')
  const rough = await Promise.all(near.map(async ({ point }) => {
    const [after, ignored] = await Promise.all([strong([...before, [me, point]], 1), strong([...before, [me, point], [foe, null]], 1)])
    return { point, loss: sign * (root.lead - after.lead), over: sign * (ignored.lead - after.lead) - usual }
  }))
  /** Что потеряет соперник, если уйдёт от хода подальше. */
  const dueOf = async (point: Point, visits: number) => {
    const after: Moves = [...before, [me, point]]
    const [free, elsewhere] = await Promise.all([strong(after, visits), strong(after, Math.ceil(visits / 2), undefined, ALL.filter((one) => far(one, point) <= 5))])
    return { free, elsewhere, due: round(sign * (elsewhere.lead - free.lead)) }
  }
  const threats = rough.filter(({ loss, over }) => loss < 2.5 && over > 5 && over < 45).sort((a, b) => a.loss - b.loss).slice(0, 3)
  if (!threats.length) return note('нет угрозы')
  // Дешёвая проверка раньше дорогой: первый взгляд часто принимает за угрозу обычный большой ход.
  const looks = await Promise.all(threats.map(async (one) => ({ ...one, ...(await dueOf(one.point, 30)) })))
  const forcing = looks.find(({ due }) => due >= 6)
  if (!forcing) return note('не угроза')
  const quiet: typeof rough = []
  for (const one of rough) if (one.over < 2 && far(one.point, forcing.point) > 1 && quiet.every((own) => far(own.point, one.point) > 1)) quiet.push(one)
  if (quiet.length < 2) return note('все угрозы')
  const tried = [forcing, ...quiet.slice(0, 3)]
  const [best, ...seen] = await Promise.all([
    strong(before, 300),
    ...tried.map(async ({ point }) => {
      const { free, elsewhere, due } = await dueOf(point, 300)
      const reply = free.infos[0]?.point
      return { point, loss: round(sign * free.lead), due, reply, away: elsewhere.infos[0]?.point, pv: free.infos[0]?.pv.slice(0, 8).map((one) => pointOf(one, SIZE)), next: elsewhere.infos[0]?.pv.slice(0, 4).map((one) => pointOf(one, SIZE)) }
    }),
  ])
  const options = seen.map((one) => ({ ...one, loss: round(sign * best!.lead - one.loss) }))
  const [main, ...others] = options
  if (main!.loss > 1.5 || main!.due < 7 || !main!.reply || far(main!.reply, main!.point) > 3) return note(main!.loss > 1.5 ? 'плохой ход' : 'слабая угроза')
  const kept = [main!, ...others.filter(({ due }) => due <= 2)]
  if (kept.length < 3) return note('тоже угрозы')
  note('force')
  appendFileSync('.work/attack.jsonl', `${JSON.stringify({ theme: 'force', game, ply, color: me, black, white, last: before.at(-1)![1], lead: round(sign * root.lead), options: kept })}\n`)
}

const [games = 50, from = 0] = process.argv.slice(2).map(Number)
let index = -1
const jobs = new Set<Promise<void>>()
for await (const line of createInterface({ input: createReadStream('.work/sources/jgdb-games.txt.gz').pipe(createGunzip()) })) {
  index++
  if (index < from) continue
  if (index >= from + games) break
  const [game, sgf] = line.split('\t') as [string, string]
  if (/AB\[|HA\[[1-9]/.test(sgf)) continue
  const moves = [...sgf.matchAll(/;\s*([BW])\[([a-s]{0,2})\]/g)].map(([, color, point]) => [color, point || null] as [Color, Point | null])
  const ply = PLIES[index % PLIES.length]!
  if (moves.length < ply + 40 || !moves.slice(0, ply).every(([, point], i) => point && moves[i]![0] === (i % 2 ? 'W' : 'B'))) continue
  if (jobs.size >= 32) await Promise.race(jobs)
  const job: Promise<void> = study(game, moves, ply).then(() => void jobs.delete(job))
  jobs.add(job)
}
await Promise.all(jobs)
tell()
process.exit()
