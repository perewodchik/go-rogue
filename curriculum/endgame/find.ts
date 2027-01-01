// Концы партий, где каждое место считается целиком: node curriculum/endgame/find.ts <доля> <долей> [с какой партии] [номер файла]
//
// Берёт партии из .work/end-games.jsonl, снимает мёртвые камни и идёт от конца назад. Итог в .work/endgame-<номер>.jsonl.
import { readFileSync, writeFileSync } from 'node:fs'
import { Board, type Color, coordsOf, type Point } from '../../packages/go/src/index.ts'
import { LIMIT } from './areas.ts'
import { type Place, readPlaces } from './places.ts'

export interface Found {
  game: string
  ply: number
  size: number
  black: Point[]
  white: Point[]
  turn: Color
  /** Сколько мёртвых камней убрали. */
  dead: number
  places: Place[]
}
const SIZE = 9
const [share = 0, shares = 1, from = 0, file = share] = process.argv.slice(2).map(Number)
interface Game { moves: (Point | null)[]; owns: string[] }
const lines: string[] = []
const games = readFileSync('.work/end-games.jsonl', 'utf8').trim().split('\n').map((line) => JSON.parse(line) as Game)
LIMIT.boards = 4_000
const count = { games: 0, unclear: 0, big: 0, cold: 0 }
for (const [at, { moves, owns }] of games.entries()) {
  if (at < from || at % shares !== share) continue
  count.games++
  const board = new Board(SIZE)
  const seen = new Set<string>()
  for (const [i, point] of moves.entries()) {
    // owns[i] это доска до хода i.
    const own = owns[i]!
    const { black, white } = board.stones()
    const turn = i % 2 ? 'W' : 'B'
    if (i >= 20) {
      const of = (stone: Point) => Number(own[coordsOf(stone)[1] * SIZE + coordsOf(stone)[0]])
      const isUnclear = black.some((stone) => of(stone) > 1 && of(stone) < 8) || white.some((stone) => of(stone) > 1 && of(stone) < 8)
      if (isUnclear) count.unclear++
      else {
        const left = { size: SIZE, black: black.filter((stone) => of(stone) > 7), white: white.filter((stone) => of(stone) < 2) }
        const key = JSON.stringify(left)
        const places = seen.has(key) ? [] : readPlaces(left)
        seen.add(key)
        if (!places) count.big++
        else if (!places.some(({ heat }) => heat >= 0.5)) count.cold++
        else lines.push(JSON.stringify({ game: `self-${at}`, ply: i, ...left, turn, dead: black.length + white.length - left.black.length - left.white.length, places } satisfies Found))
      }
    }
    if (!board.play({ color: turn, point }).ok) break
  }
}
writeFileSync(`.work/endgame-${file}.jsonl`, `${lines.join('\n')}\n`)
console.log(share, count, 'позиций', lines.length)
