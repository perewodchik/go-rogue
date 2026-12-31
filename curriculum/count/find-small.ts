// Доигранные партии 9×9 и 13×13 для шага «Назовите счёт»: node curriculum/count/find-small.ts <9 или 13>
//
// Берёт партии замера силы ботов: они кончаются двумя пасами, и итог записан по площади, с коми 6,5.
// Мёртвые камни снимает KataGo. Верим позиции, если площадь даёт записанный итог, а по территории победитель тот же.
// Итог в .work/count-<размер>.jsonl.
import { readFileSync, writeFileSync } from 'node:fs'
import { Board, type Color, coordsOf, otherColor, type Point, sumUp } from '../../packages/go/src/index.ts'
import { MODEL } from '../../packages/engine/check/katago.ts'
import { type Moves, start } from '../kata.ts'

const SIZE = Number(process.argv[2] ?? 9)
const KOMI = 6.5
interface Game { size: number; black: string; white: string; winner: Color; margin: number | null; moves: (Point | null)[] }
const look = start(MODEL, SIZE)
const games = readFileSync('.work/ogs/games.jsonl', 'utf8').trim().split('\n').map((line) => JSON.parse(line) as Game)
const dropped: Record<string, number> = {}
const drop = (why: string) => void (dropped[why] = (dropped[why] ?? 0) + 1)
const lines: string[] = []

async function study({ black: first, white: second, winner, margin, moves: points }: Game): Promise<void> {
  const moves: Moves = points.map((point, i) => [i % 2 ? 'W' : 'B', point])
  const board = new Board(SIZE)
  const prisoners: Record<Color, number> = { B: 0, W: 0 }
  if (moves.some(([color, point]) => {
    const played = board.play({ color, point })
    if (played.ok) prisoners[color] += played.captured.length
    return !played.ok
  })) return drop('ход')
  const { own } = await look(moves, 16)
  const at = (point: Point) => own[coordsOf(point)[1] * SIZE + coordsOf(point)[0]]!
  const { black, white } = board.stones()
  if ([...black, ...white].some((point) => Math.abs(at(point)) < 0.8)) return drop('неясные камни')
  const dead = [...black.filter((point) => at(point) < 0), ...white.filter((point) => at(point) > 0)]
  for (const point of dead) prisoners[otherColor(board.at(point)!)]++
  board.remove(dead)
  const count = { prisoners, komi: KOMI }
  const area = sumUp(board, 'area', count)
  const land = sumUp(board, 'territory', count)
  const lead = area.B.all - area.W.all
  if (lead !== (winner === 'B' ? margin! : -margin!)) return drop('счёт не сошёлся')
  if (Math.sign(lead) !== Math.sign(land.B.all - land.W.all)) return drop('правила спорят')
  if (area.B.land + area.B.more + area.W.land + area.W.more !== SIZE * SIZE) return drop('ничьи пункты')
  if (Math.min(land.B.land, land.W.land) < 9) return drop('мало земли')
  const left = board.stones()
  lines.push(JSON.stringify({ name: `${first}-${second}`, black: left.black, white: left.white, count, lead, B: area.B.all, stones: left.black.length + left.white.length }))
}
const ended = games.filter(({ size, margin, moves }) => size === SIZE && margin !== null && margin <= (SIZE === 9 ? 14 : 30) && moves.at(-1) === null && moves.at(-2) === null)
// По восемь сразу: KataGo считает их вместе.
for (let i = 0; i < ended.length && lines.length < 40; i += 8) await Promise.all(ended.slice(i, i + 8).map(study))
writeFileSync(`.work/count-${SIZE}.jsonl`, `${[...new Set(lines)].join('\n')}\n`)
console.log(JSON.stringify({ found: new Set(lines).size, dropped }))
process.exit()
