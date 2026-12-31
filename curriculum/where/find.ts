// Позиции «Где ходить?»: node curriculum/where/find.ts <сколько партий> <с какой>
//
// Берёт спокойные места из партий людей. Варианты это лучший ход и ходы, которые любят игроки 12 кю.
// KataGo говорит, сколько очков теряет каждый и что на доске меняется: чьи камни слабеют, где сдвинулась граница.
// Спорные позиции не берём: каждый вариант либо почти равен лучшему, либо заметно хуже. Итог в .work/where.jsonl.
import { appendFileSync, createReadStream } from 'node:fs'
import { createInterface } from 'node:readline'
import { createGunzip } from 'node:zlib'
import { Board, type Color, coordsOf, otherColor, type Point, pointAt } from '../../packages/go/src/index.ts'
import { MODEL, pointOf } from '../../packages/engine/check/katago.ts'
import { type Moves, type Seen, start } from '../kata.ts'
import { HUMAN } from '../../packages/engine/check/ogs/players.ts'

const SIZE = 19
const PLIES = [22, 30, 38, 46, 54, 62]
/** Почти равен лучшему: тоже верный. Хуже этого: ошибка. Между ними вариант не берём. */
const GOOD = 1.2
const BAD = 3.5
const PROFILE = 'rank_12k'
const strong = start(MODEL)
const human = start(HUMAN)
/** Сколько позиций и почему отпало. */
const dropped: Record<string, number> = {}
const drop = (why: string) => void (dropped[why] = (dropped[why] ?? 0) + 1)
const tell = () => console.log(JSON.stringify(dropped))
process.on('SIGTERM', () => {
  tell()
  process.exit()
})

const far = (a: Point, b: Point) => {
  const [[x, y], [i, j]] = [coordsOf(a), coordsOf(b)]
  return Math.max(Math.abs(x - i), Math.abs(y - j))
}
const at = (point: Point) => {
  const [x, y] = coordsOf(point)
  return y * SIZE + x
}

async function study(game: string, moves: Moves, ply: number): Promise<void> {
  const before = moves.slice(0, ply)
  const me = otherColor(before.at(-1)![0])
  const foe = otherColor(me)
  const sign = me === 'B' ? 1 : -1
  const board = new Board(SIZE)
  for (const [color, point] of before) if (!board.play({ color, point }).ok) return
  const { black, white } = board.stones()
  // Камни под атари и только что поставленный клинч: это уже тактика.
  if ([...black, ...white].some((point) => board.grid.group(board.indexOf(point)).liberties.length < 2)) return drop('атари')
  const quick = await strong(before, 1)
  if (Math.abs(quick.lead) > 12) return drop('счёт')
  const liked = await human(before, 1, PROFILE)
  const root = quick
  const top1 = root.policy.slice(0, -1).reduce((most, share, i, all) => (share > all[most]! ? i : most), 0)
  const best = pointAt(top1 % SIZE, Math.floor(top1 / SIZE))
  // Любимые ходы людей, не рядом друг с другом: вариант должен быть другим планом.
  const options: Point[] = [best]
  const popular = liked.policy.slice(0, -1).map((share, i) => ({ share, point: pointAt(i % SIZE, Math.floor(i / SIZE)) })).sort((a, b) => b.share - a.share)
  for (const { share, point } of popular) if (options.length < 8 && share > 0.008 && options.every((own) => far(own, point) > 2)) options.push(point)
  if (options.length < 3) return drop('мало вариантов')
  // Дешёвый отсев: есть ли среди вариантов ошибка, которую люди любят.
  const rough = (await Promise.all(options.map((point) => strong([...before, [me, point]], 1)))).map(({ lead }) => sign * lead)
  const high = Math.max(...rough)
  if (high - rough[0]! > 1.5 || rough.filter((lead) => high - lead > BAD - 1).length < 1) return drop('нет ошибок')
  if (!options.some((point, i) => high - rough[i]! > BAD - 0.5 && liked.policy[at(point)]! > 0.12)) return drop('так не ходят')
  const after = await Promise.all(options.map((point) => strong([...before, [me, point]], 100)))
  const leads = after.map(({ lead }) => sign * lead)
  const top = Math.max(...leads)
  const all = options.map((point, i) => ({ point, loss: Math.round((top - leads[i]!) * 10) / 10, share: Math.round(liked.policy[at(point)]! * 100) / 100, seen: after[i]! }))
  const goods = all.filter(({ loss }) => loss <= GOOD).slice(0, 2)
  const wrong = all.filter(({ loss }) => loss >= BAD).slice(0, 4 - goods.length)
  const kept = [...goods, ...wrong]
  if (!goods.length || kept.length < 3) return drop('спорно')
  // Кто-то на 12 кю и правда так сходит.
  if (!wrong.some(({ share }) => share > 0.12)) return drop('так не ходят')
  // Ушли в другое место: куда сходит соперник и что тогда станет с доской.
  const away = await strong([...before, [me, null]], 150)
  const main = kept[0]!
  const groups: { stones: Point[]; color: Color }[] = []
  const done = new Set<number>()
  for (const [color, stones] of [['B', black], ['W', white]] as const)
    for (const stone of stones) {
      const index = board.indexOf(stone)
      if (done.has(index)) continue
      const own = board.grid.group(index).stones
      own.forEach((one) => done.add(one))
      groups.push({ color, stones: own.map((one) => board.pointOf(one)!) })
    }
  /** Насколько камни живы у хозяина: 1 точно живы, −1 точно сняты. */
  const alive = (seen: Seen, { stones, color }: (typeof groups)[number]) => Math.round((stones.reduce((sum, point) => sum + seen.own[at(point)]!, 0) / stones.length) * (color === 'B' ? 1 : -1) * 100) / 100
  const facts = (seen: Seen) => ({
    groups: groups.map((group) => ({ color: group.color === me ? 'свои' : 'чужие', first: group.stones[0], n: group.stones.length, best: alive(main.seen, group), here: alive(seen, group) })).filter(({ best, here }) => Math.abs(best - here) > 0.2),
    // Девять частей доски: на сколько очков лучше нам после верного хода.
    parts: Array.from({ length: 9 }, (_, part) => {
      let sum = 0
      for (let i = 0; i < SIZE * SIZE; i++) if (Math.min(2, Math.floor((i % SIZE) / 6.34)) + 3 * Math.min(2, Math.floor(Math.floor(i / SIZE) / 6.34)) === part) sum += sign * (main.seen.own[i]! - seen.own[i]!)
      return Math.round(sum)
    }),
  })
  const firm = await Promise.all(kept.map(({ point }) => strong([...before, [me, point]], 400)))
  const sure = firm.map(({ lead }) => sign * lead)
  const peak = Math.max(...sure)
  const losses = sure.map((lead) => Math.round((peak - lead) * 10) / 10)
  // Больше просмотров, а решение то же.
  if (!kept.every(({ loss }, i) => (loss <= GOOD ? losses[i]! <= GOOD + 0.3 : losses[i]! >= BAD - 0.5))) return drop('передумал')
  drop('взято')
  appendFileSync('.work/where.jsonl', `${JSON.stringify({
    game, ply, color: me, black, white, last: before.at(-1)![1], lead: Math.round(sign * root.lead * 10) / 10,
    options: kept.map(({ point, share, seen }, i) => ({ point, loss: losses[i], share, pv: firm[i]!.infos[0]?.pv.slice(0, 6).map((one) => pointOf(one, SIZE)), ...(i && { facts: facts(seen) }) })),
    away: { point: away.infos[0]?.point, cost: Math.round((sign * (main.seen.lead - away.lead)) * 10) / 10, facts: facts(away) },
    foe,
  })}\n`)
}

const [count = 50, from = 0] = process.argv.slice(2).map(Number)
let index = -1
const jobs = new Set<Promise<void>>()
for await (const line of createInterface({ input: createReadStream('.work/sources/jgdb-games.txt.gz').pipe(createGunzip()) })) {
  index++
  if (index < from) continue
  if (index >= from + count) break
  const [game, sgf] = line.split('\t') as [string, string]
  if (/AB\[|HA\[[1-9]/.test(sgf)) continue
  const moves = [...sgf.matchAll(/;\s*([BW])\[([a-s]{0,2})\]/g)].map(([, color, point]) => [color, point || null] as [Color, Point | null])
  // Из одной партии не больше одной позиции: место в ней сдвигается от партии к партии.
  const ply = PLIES[index % PLIES.length]!
  if (moves.length < ply + 40 || !moves.slice(0, ply).every(([, point]) => point)) continue
  if (jobs.size >= 10) await Promise.race(jobs)
  const job: Promise<void> = study(game, moves, ply).then(() => void jobs.delete(job))
  jobs.add(job)
}
await Promise.all(jobs)
tell()
console.log('готово', from, index)
process.exit()
