// Партии, которые ещё идут, для урока 6.23: node curriculum/count/find-middle.ts
//
// Берёт досчитанные партии из .work/count.jsonl и отступает от конца на 80 ходов. KataGo говорит, кто впереди.
// Годятся только ясные места: кто-то впереди больше чем на 9 очков или разница не больше двух,
// и записанный итог партии говорит то же самое. Идёт несколько минут. Итог в .work/count-middle.jsonl.
import { appendFileSync, createReadStream, readFileSync, writeFileSync } from 'node:fs'
import { createInterface } from 'node:readline'
import { createGunzip } from 'node:zlib'
import { Board, type Color } from '../../packages/go/src/index.ts'
import { MODEL } from '../../packages/engine/check/katago.ts'
import { type Moves, start } from '../kata.ts'

const BACK = 80
const VISITS = 200
interface Found { name: string; margin: number; B: number; W: number }
const known = new Map(
  ['count', 'count-first'].flatMap((file) =>
    readFileSync(`.work/${file}.jsonl`, 'utf8').trim().split('\n').map((line) => JSON.parse(line) as Found),
  ).map((one) => [one.name, one]),
)
const look = start(MODEL)
const OUT = '.work/count-middle.jsonl'
writeFileSync(OUT, '')
let found = 0
const sideOf = (lead: number) => (Math.abs(lead) <= 2 ? 'even' : lead > 9 ? 'B' : lead < -9 ? 'W' : '')

async function study({ name, margin, B, W }: Found, sgf: string): Promise<void> {
  const moves: Moves = [...sgf.matchAll(/;([BW])\[([a-s]{2}|tt|)\]/g)].map(([, color, point]) => [color as Color, !point || point === 'tt' ? null : point])
  const before = moves.slice(0, -BACK)
  const board = new Board(19)
  const prisoners: Record<Color, number> = { B: 0, W: 0 }
  for (const [color, point] of before) {
    const played = board.play({ color, point })
    if (played.ok) prisoners[color] += played.captured.length
  }
  const { lead } = await look(before, VISITS)
  const side = sideOf(lead)
  if (!side || side !== sideOf(margin)) return
  found++
  appendFileSync(OUT, JSON.stringify({ name, ...board.stones(), prisoners, lead: Math.round(lead * 10) / 10, margin, final: { B, W }, side, ply: before.length }) + '\n')
}

const jobs: Promise<void>[] = []
for await (const line of createInterface({ input: createReadStream('.work/sources/jgdb-games.txt.gz').pipe(createGunzip()) })) {
  const [name = '', sgf = ''] = line.split('\t')
  const one = known.get(name)
  if (!one) continue
  known.delete(name)
  if (sideOf(one.margin)) jobs.push(study(one, sgf))
  if (!known.size) break
}
await Promise.all(jobs)
console.log(jobs.length, found)
process.exit()
