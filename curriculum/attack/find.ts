// Позиции курса «Атака и защита»: node curriculum/attack/find.ts <сколько партий> <с какой>
//
// Берёт середину партий людей и смотрит, на какую тему курса похоже место. Всё измерено KataGo:
// weak: одна группа явно слабее остальных. attack: лучший ход нападает на слабую группу, не касаясь её, а касание хуже.
// gain: лучший ход нападает и даёт очки. save: спасает свою группу. force: на этот ход соперник обязан ответить.
// stop: нападать дальше хуже, чем пойти в другое место. Итог в .work/attack.jsonl.
import { appendFileSync, createReadStream } from 'node:fs'
import { createInterface } from 'node:readline'
import { createGunzip } from 'node:zlib'
import { Board, type Color, coordsOf, otherColor, type Point, pointAt } from '../../packages/go/src/index.ts'
import { MODEL, pointOf } from '../../packages/engine/check/katago.ts'
import { HUMAN } from '../../packages/engine/check/ogs/players.ts'
import { type Moves, type Seen, start } from '../kata.ts'

const SIZE = 19
const PLIES = [36, 44, 52, 60, 68, 76, 84, 92]
const GOOD = 1.2
const BAD = 3
const PROFILE = 'rank_12k'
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

const gap = (a: Point, b: Point) => {
  const [[x, y], [i, j]] = [coordsOf(a), coordsOf(b)]
  return [Math.abs(x - i), Math.abs(y - j)] as const
}
const far = (a: Point, b: Point) => Math.max(...gap(a, b))
const at = (point: Point) => {
  const [x, y] = coordsOf(point)
  return y * SIZE + x
}
const round = (n: number, k = 10) => Math.round(n * k) / k
interface Team {
  color: Color
  stones: Point[]
}
/** Группа в обычном смысле: камни одного цвета рядом, через пункт или ходом коня. */
function teamsOf(black: Point[], white: Point[]): Team[] {
  return ([['B', black], ['W', white]] as const).flatMap(([color, all]) => {
    const left = new Set(all)
    const teams: Team[] = []
    for (const first of all) {
      if (!left.delete(first)) continue
      const stones = [first]
      for (const one of stones)
        for (const two of [...left]) {
          const [x, y] = gap(one, two)
          if (x + y <= 2 || (x + y === 3 && x && y)) {
            left.delete(two)
            stones.push(two)
          }
        }
      teams.push({ color, stones })
    }
    return teams
  })
}
const alive = (seen: Seen, { stones, color }: Team) =>
  round((stones.reduce((sum, point) => sum + seen.own[at(point)]!, 0) / stones.length) * (color === 'B' ? 1 : -1), 100)
const reach = (point: Point, { stones }: Team) => Math.min(...stones.map((one) => far(point, one)))
/** Касается: стоит вплотную. */
const touches = (point: Point, { stones }: Team) => stones.some((one) => gap(point, one).reduce((a, b) => a + b) === 1)

async function study(game: string, moves: Moves, ply: number): Promise<void> {
  const before = moves.slice(0, ply)
  const me = otherColor(before.at(-1)![0])
  const foe = otherColor(me)
  const sign = me === 'B' ? 1 : -1
  const board = new Board(SIZE)
  for (const [color, point] of before) if (!point || !board.play({ color, point }).ok) return
  const { black, white } = board.stones() as { black: Point[]; white: Point[] }
  if ([...black, ...white].some((point) => board.grid.group(board.indexOf(point)).liberties.size < 2)) return note('атари')
  const root = await strong(before, 1)
  if (Math.abs(root.lead) > 15) return note('счёт')
  const teams = teamsOf(black, white).filter(({ stones }) => stones.length >= 3)
  const shaky = teams.filter((team) => Math.abs(alive(root, team)) < 0.5)
  if (!shaky.length) return note('все сильные')
  const liked = await human(before, 1, PROFILE)
  const ranked = (shares: number[]) =>
    shares.slice(0, -1).map((share, i) => ({ share, point: pointAt(i % SIZE, Math.floor(i / SIZE)) })).sort((a, b) => b.share - a.share)
  const best = ranked(root.policy)[0]!.point
  const options: Point[] = [best]
  for (const { share, point } of ranked(liked.policy))
    if (options.length < 8 && share > 0.012 && options.every((own) => far(own, point) > 1)) options.push(point)
  if (options.length < 3) return note('мало вариантов')
  const base = { game, ply, color: me, black, white, last: before.at(-1)![1] }
  const save = (theme: string, extra: object) => {
    note(theme)
    appendFileSync('.work/attack.jsonl', `${JSON.stringify({ theme, ...base, ...extra })}\n`)
  }

  // Слабая группа: одна шаткая, остальные стоят твёрдо.
  if (teams.length >= 4 && teams.length <= 7 && shaky.length === 1 && reach(best, shaky[0]!) <= 3) {
    const seen = await strong(before, 100)
    const all = teams.map((team) => ({ ...team, alive: alive(seen, team) })).sort((a, b) => a.alive - b.alive)
    if (all[0]!.alive < 0.45 && all[0]!.alive > -0.5 && all[1]!.alive > 0.72) {
      const away = await strong([...before, [all[0]!.color === me ? me : foe, null] as Moves[number]].slice(0, ply + 1), 1)
      save('weak', { teams: all, best: seen.infos[0]?.point, pv: seen.infos[0]?.pv.slice(0, 6).map((one) => pointOf(one, SIZE)), lead: round(sign * seen.lead), away: round(sign * away.lead) })
    }
  }

  const rough = (await Promise.all(options.map((point) => strong([...before, [me, point]], 1)))).map(({ lead }) => sign * lead)
  const high = Math.max(...rough)
  if (high - rough[0]! > 1.5 || !rough.some((lead) => high - lead > BAD - 1)) return note('нет ошибок')
  const cheap = options.map((point, i) => ({ point, loss: high - rough[i]!, share: round(liked.policy[at(point)]!, 100) }))
  const right = cheap.filter(({ loss }) => loss <= 1.5).slice(0, 2)
  const wrong = cheap.filter(({ loss }) => loss >= BAD - 0.5).sort((a, b) => b.share - a.share).slice(0, 5)
  const tried = [...right, ...wrong]
  if (right[0]?.point !== best || tried.length < 3) return note('спорно')
  if (!wrong.some(({ share }) => share > 0.06)) return note('так не ходят')

  const near = shaky.filter((team) => reach(best, team) <= 4)
  const foes = near.filter(({ color }) => color === foe)
  const owns = near.filter(({ color }) => color === me)
  let theme = ''
  if (foes.length && !owns.length) {
    const target = foes[0]!
    theme = !touches(best, target) && reach(best, target) >= 2 && wrong.some(({ point }) => touches(point, target)) ? 'attack' : 'gain'
  } else if (owns.length && !foes.length) theme = 'save'
  else if (!near.length) {
    const target = shaky.find((team) => team.color === foe && wrong.some(({ point }) => reach(point, team) <= 2))
    if (target && reach(best, target) >= 6) theme = 'stop'
  }

  /** Сколько соперник потеряет, если не ответит на ход. */
  const dues = async (visits: number, list: { point: Point }[], own: Seen[]) => {
    const ignored = await Promise.all(list.map(({ point }) => strong([...before, [me, point], [foe, null]], visits)))
    return ignored.map((one, i) => ({ due: round(sign * (one.lead - own[i]!.lead)), next: one.infos[0]?.point }))
  }
  const isForcing = (list: { due: number }[]) => list[0]!.due >= 13 && list.slice(1).filter(({ due }) => due <= 8).length >= 2
  const first = await Promise.all(tried.map(({ point }) => strong([...before, [me, point]], 1)))
  const mayForce = isForcing(await dues(1, tried, first))
  if (!theme && !mayForce) return note('без темы')
  const seen = await Promise.all(tried.map(({ point }) => strong([...before, [me, point]], 100)))
  const top = Math.max(...seen.map(({ lead }) => sign * lead))
  // Первый взгляд ошибается, поэтому спорные варианты убираем, а позицию оставляем.
  const known = tried.map((one, i) => ({ ...one, loss: round(top - sign * seen[i]!.lead), seen: seen[i]! }))
  const strict = known.filter(({ loss }) => loss >= BAD - 0.3)
  const kept = [...known.filter(({ loss }) => loss <= GOOD).slice(0, 2), ...strict].slice(0, 4)
  if (kept[0]?.point !== best || kept.filter(({ loss }) => loss > GOOD).length < 2) return note('передумал')
  const goods = kept
  const facts = (own: Seen) => ({
    teams: teamsOf(black, white).map((team) => ({ color: team.color === me ? 'свои' : 'чужие', stones: team.stones, best: alive(goods[0]!.seen, team), here: alive(own, team) })).filter((one) => Math.abs(one.best - one.here) > 0.2),
    parts: Array.from({ length: 9 }, (_, part) => {
      let sum = 0
      for (let i = 0; i < SIZE * SIZE; i++) if (Math.min(2, Math.floor((i % SIZE) / 6.34)) + 3 * Math.min(2, Math.floor(Math.floor(i / SIZE) / 6.34)) === part) sum += sign * (goods[0]!.seen.own[i]! - own.own[i]!)
      return Math.round(sum)
    }),
  })
  const due = await dues(40, kept, kept.map((one) => one.seen))
  const reply = pointOf(kept[0]!.seen.infos[0]!.pv[0]!, SIZE)
  const isForce = isForcing(due) && !!reply && far(reply, best) <= 2
  if (!theme && !isForce) return note('без темы')
  const firm = await Promise.all(kept.map(({ point }) => strong([...before, [me, point]], 300)))
  const peak = Math.max(...firm.map(({ lead }) => sign * lead))
  const losses = firm.map(({ lead }) => round(peak - sign * lead))
  if (!kept.every(({ loss }, i) => (loss <= GOOD ? losses[i]! <= GOOD + 0.2 : losses[i]! >= BAD - 0.3))) return note('передумал дважды')
  const away = await strong([...before, [me, null]], 100)
  const target = near.length ? near : shaky
  const packed = {
    lead: round(sign * root.lead),
    target: target.map((team) => ({ ...team, alive: alive(root, team) })),
    options: kept.map(({ point, share, seen: own }, i) => ({ point, loss: losses[i], share, ...due[i]!, pv: firm[i]!.infos[0]?.pv.slice(0, 8).map((one) => pointOf(one, SIZE)), ...(i && { facts: facts(own) }) })),
    away: { point: away.infos[0]?.point, cost: round(sign * (goods[0]!.seen.lead - away.lead)), facts: facts(away) },
  }
  if (theme) save(theme, packed)
  if (isForce) save('force', packed)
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
  if (jobs.size >= 48) await Promise.race(jobs)
  const job: Promise<void> = study(game, moves, ply).then(() => void jobs.delete(job))
  jobs.add(job)
}
await Promise.all(jobs)
tell()
console.log('готово', from, index)
process.exit()
