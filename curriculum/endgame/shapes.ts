// Приёмы на краю: случайные границы у нижнего края между двумя живыми стенами, из них остаются те, где верный ход один.
//   node curriculum/endgame/shapes.ts <секунд> <зерно>
// Итог в .work/endgame-shape<зерно>.jsonl, дальше те же проверки, что и у позиций из партий.
import { appendFileSync, rmSync } from 'node:fs'
import { BLACK, Board, type Color, pointAt, type Point, WHITE } from '../../packages/go/src/index.ts'
import { LIMIT, TooBig } from './areas.ts'
import type { Found } from './find.ts'
import { readPlaces } from './places.ts'
import { Table } from './tree.ts'

const [seconds = 50, seed = 1] = process.argv.slice(2).map(Number)
const WALLS = ['.X.XO.O..', '.X.XO.O..', 'XXXXOOOOO', '.X.XO..O.', '.X.XO..O.', '...XO....', '.X.....O.', '.........', '.........']
const OUT = `.work/endgame-shape${seed}.jsonl`
rmSync(OUT, { force: true })
LIMIT.boards = 800
let state = seed * 7919
const random = () => ((state = (state * 48271) % 2147483647) / 2147483647)
const seen = new Set<string>()
const end = Date.now() + seconds * 1000
let made = 0
while (Date.now() < end) {
  const black: Point[] = []
  const white: Point[] = []
  for (const [y, row] of WALLS.entries())
    for (const [x, cell] of [...row].entries()) {
      const isFree = y > 5 && x > 1 && x < 7
      // Чем ближе к чужой стене, тем реже свой камень.
      const isBlack = random() < 0.85 - (x - 2) * 0.175
      const stone = isFree ? (random() < 0.5 ? (isBlack ? 'X' : 'O') : '.') : cell
      if (stone === 'X') black.push(pointAt(x, y))
      if (stone === 'O') white.push(pointAt(x, y))
    }
  const key = `${black}|${white}`
  if (seen.has(key)) continue
  seen.add(key)
  const board = Board.from({ size: 9, black, white })
  if ([...black, ...white].some((point) => board.liberties(point).length < 2)) continue
  const stones = { size: 9, black, white }
  const places = readPlaces(stones, 8)
  const hot = places?.filter(({ heat }) => heat >= 0.5)
  if (!places || hot?.length !== 1 || hot[0]!.hasKo) continue
  for (const turn of ['B', 'W'] as Color[]) {
    try {
      const table = new Table(stones, places, 1)
      const [first, second] = table.options(turn === 'B' ? BLACK : WHITE)
      if (!first || !second || first.value - second.value < 1) continue
    } catch (error) {
      if (error instanceof TooBig) continue
      throw error
    }
    appendFileSync(OUT, `${JSON.stringify({ game: `self-s${seed}`, ply: ++made, ...stones, turn, dead: 0, places } satisfies Found)}\n`)
    break
  }
}
console.log(seed, 'досок', seen.size, 'годных', made)
