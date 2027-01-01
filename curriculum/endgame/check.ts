// Две проверки найденного. Итоги в .work, строка на доску.
//   node curriculum/endgame/check.ts wide <доля> <долей> [файл с именами досок]   сошёлся ли счёт, если взять каждое место на шаг шире
//   node curriculum/endgame/check.ts kata 0 1 [файл] сходится ли счёт с KataGo до 0,6 очка, кто бы ни ходил первым
import { appendFileSync, existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { coordsOf } from '../../packages/go/src/index.ts'
import { Area, gridOf, indexOn, LIMIT } from './areas.ts'
import { outcome } from './games.ts'
import { type Stones, start } from './kata.ts'
import { type Place, REACH, readPlaces } from './places.ts'

const OUT = '.work/end-kata.txt'
/** Ходов перебора. У спорных досок берём больше: END_VISITS=600. */
const VISITS = Number(process.env['END_VISITS'] ?? 60)
type Found = Stones & { game: string; ply: number; places: Place[] }
/** Имя доски: партия и ход. */
export const keyOf = ({ game, ply }: Found) => `${game.slice(5)}/${ply}`

/** Готовая земля вне мест: чья, видно по камням вокруг. */
export function landOf(stones: Stones, places: readonly Pick<Place, 'points'>[]): number {
  const grid = gridOf(stones)
  const taken = new Set(places.flatMap(({ points }) => points.map((point) => indexOn(grid, point))))
  const seen = new Set<number>()
  let sum = 0
  for (const start of grid.points()) {
    if (grid.cells[start] || taken.has(start) || seen.has(start)) continue
    const region = [start]
    seen.add(start)
    let touches = 0
    for (let k = 0; k < region.length; k++)
      for (const way of grid.around) {
        const next = region[k]! + way
        const cell = grid.cells[next]!
        if (cell === 1 || cell === 2) touches |= cell
        else if (!cell && !taken.has(next) && !seen.has(next)) {
          seen.add(next)
          region.push(next)
        }
      }
    sum += touches === 1 ? region.length : touches === 2 ? -region.length : 0
  }
  return sum
}
/** На сколько впереди чёрные на всей доске, если первыми пойдут чёрные или белые. */
export function leadOf(stones: Stones, places: readonly Place[], isBlack: boolean): number {
  const grid = gridOf(stones)
  const games = places.map(({ points }) => new Area(grid, points.map((point) => indexOn(grid, point)), 1).game)
  return landOf(stones, places) + outcome(games, isBlack)
}

/** Тот же счёт, если взять места на шаг шире. Не сошёлся или не влез: null. */
export function isSteady(stones: Stones, places: readonly Place[]): boolean | null {
  LIMIT.boards = 60_000
  const wide = readPlaces(stones, 14, REACH + 1)
  if (!wide) return null
  return [true, false].every((isBlack) => leadOf(stones, wide, isBlack) === leadOf(stones, places, isBlack))
}

if (import.meta.main) {
  const [mode, share = '0', shares = '1', only] = process.argv.slice(2)
  const chosen = only && readFileSync(only, 'utf8').trim().split('\n')
  const all = readdirSync('.work')
    .filter((file) => /^end-candidates-\w+\.jsonl$/.test(file))
    .toSorted()
    // Составленные формы раньше позиций из партий.
    .toReversed()
    .flatMap((file) => readFileSync(`.work/${file}`, 'utf8').trim().split('\n').map((line) => (JSON.parse(line) as { found: Found }).found))
  const boards = [...new Map(all.map((found) => [keyOf(found), found])).entries()].filter(([key]) => !chosen || chosen.includes(key))
  if (mode === 'wide') {
    const known = readdirSync('.work').filter((file) => file.startsWith('end-wide-')).map((file) => readFileSync(`.work/${file}`, 'utf8')).join('\n')
    const lines = boards
      .filter(([key]) => !known.includes(`${key} `))
      .filter((_, i) => i % Number(shares) === Number(share))
      .map(([key, found]) => `${key} ${isSteady(found, found.places)}`)
    writeFileSync(`.work/end-wide-${share}-${Date.now()}.txt`, `${lines.join('\n')}\n`)
    console.log(share, Object.fromEntries(['true', 'false', 'null'].map((word) => [word, lines.filter((line) => line.endsWith(word)).length])))
  } else await askKatago(boards)
  process.exit()
}

async function askKatago(boards: [string, Found][]): Promise<void> {
  const known = existsSync(OUT) ? readFileSync(OUT, 'utf8') : ''
  const look = start()
  const count = { good: 0, dead: 0, lead: 0 }
  const waiting = boards.filter(([key]) => !known.includes(`${key} `))
  const study = async ([key, one]: [string, Found]) => {
    const [first, second] = await Promise.all([look(one, 'B', [], VISITS), look(one, 'W', [], VISITS)])
    const alive = Math.min(
      ...[...one.black, ...one.white].map((point) => {
        const [x, y] = coordsOf(point)
        const sign = one.black.includes(point) ? 1 : -1
        return Math.min(first.own[y * one.size + x]! * sign, second.own[y * one.size + x]! * sign)
      }),
    )
    const gaps = [first.lead - leadOf(one, one.places, true), second.lead - leadOf(one, one.places, false)]
    // Камень, который ещё могут снять, бывает и предметом спора: решает счёт, а не он.
    const verdict = gaps.every((gap) => Math.abs(gap) <= 0.6) ? 'good' : alive < 0.8 ? 'dead' : 'lead'
    count[verdict]++
    appendFileSync(OUT, `${key} ${verdict} ${alive.toFixed(2)} ${gaps.map((gap) => gap.toFixed(2)).join(' ')}\n`)
  }
  await Promise.all(Array.from({ length: 24 }, async () => { for (let one = waiting.shift(); one; one = waiting.shift()) await study(one) }))
  console.log(count)
}
