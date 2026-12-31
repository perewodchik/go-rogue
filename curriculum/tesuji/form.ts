// Ходы хорошей формы из партий: node curriculum/tesuji/form.ts <сколько партий> <с какой>
//
// Перебор форму не доказывает, поэтому судит KataGo: ход из партии лучший на доске,
// а каждый другой ход рядом теряет не меньше трёх очков. Спорные позиции не берём. Итог в .work/form.jsonl.
import { appendFileSync, createReadStream } from 'node:fs'
import { createInterface } from 'node:readline'
import { createGunzip } from 'node:zlib'
import { Board, type Color, coordsOf, otherColor, type Point, pointAt } from '../../packages/go/src/index.ts'
import { startKatago } from '../../packages/engine/check/katago.ts'

const SIZE = 19
/** Близкие к лучшему ходы тоже верны, а между ними и ошибкой должен быть просвет. */
const GOOD = 1
const BAD = 3
const VISITS = 80
type Form = 'bamboo' | 'mouth' | 'head' | 'steal'
type At = (x: number, y: number) => Color | null | undefined
const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const

function mouths(at: At, x: number, y: number, me: Color): number {
  return SIDES.filter(([i, j]) => at(x + i, y + j) === null && SIDES.filter(([a, b]) => at(x + i + a, y + j + b) === me || (x + i + a === x && y + j + b === y)).length === 3).length
}
function bamboos(at: At, x: number, y: number, me: Color): boolean {
  return SIDES.some(([i, j]) =>
    [1, -1].some((side) => {
      const [p, q] = [j * side, i * side]
      // Напарник рядом, напротив через пункт такая же пара, между парами пусто.
      return at(x + p, y + q) === me && at(x + 2 * i, y + 2 * j) === me && at(x + 2 * i + p, y + 2 * j + q) === me && at(x + i, y + j) === null && at(x + i + p, y + j + q) === null
    }),
  )
}
/** Во главе двух камней: перед их рядом, а наши камни идут рядом с ними. */
function heads(at: At, x: number, y: number, me: Color): boolean {
  const foe = otherColor(me)
  return SIDES.some(([i, j]) =>
    [1, -1].some((side) => {
      const [p, q] = [j * side, i * side]
      return at(x + i, y + j) === foe && at(x + 2 * i, y + 2 * j) === foe && at(x + i + p, y + j + q) === me && at(x + 2 * i + p, y + 2 * j + q) === me && at(x + p, y + q) === null
    }),
  )
}
function formOf(board: Board, point: Point, me: Color): Form | null {
  const { black, white } = board.stones()
  const own = new Map<string, Color>([...black.map((one) => [one, 'B'] as const), ...white.map((one) => [one, 'W'] as const)])
  const at: At = (x, y) => (x < 0 || y < 0 || x >= SIZE || y >= SIZE ? undefined : (own.get(pointAt(x, y)) ?? null))
  const [x, y] = coordsOf(point)
  if (heads(at, x, y, me)) return 'head'
  if (bamboos(at, x, y, me)) return 'bamboo'
  if (mouths(at, x, y, me)) return 'mouth'
  if (bamboos(at, x, y, otherColor(me)) || mouths(at, x, y, otherColor(me)) > 1) return 'steal'
  return null
}

const [count = 50, from = 0] = process.argv.slice(2).map(Number)
const ask = startKatago()
// Снятый по времени счёт не должен оставить KataGo без хозяина.
process.on('SIGTERM', () => process.exit())
const lines = createInterface({ input: createReadStream('.work/sources/jgdb-games.txt.gz').pipe(createGunzip()) })
let at = -1
let tried = 0
async function study(game: string, moves: [Color, Point | null][], ply: number, form: Form): Promise<void> {
  const before = moves.slice(0, ply)
  const [me, point] = moves[ply] as [Color, Point]
  const root = await ask({ size: SIZE, komi: 6.5, moves: before, visits: 1 })
  const [x, y] = coordsOf(point)
  const share = root.policy[y * SIZE + x]!
  if (share < 0.45) return
  tried++
  const board = new Board(SIZE)
  before.forEach(([color, own]) => board.play({ color, point: own }))
  const near: Point[] = []
  for (let i = -2; i <= 2; i++)
    for (let j = -2; j <= 2; j++) {
      if (x + i < 0 || y + j < 0 || x + i >= SIZE || y + j >= SIZE) continue
      const own = pointAt(x + i, y + j)
      if (board.refusal(me, own) === null) near.push(own)
    }
  const sign = me === 'B' ? 1 : -1
  const judged = async (visits: number, good: number, bad: number) => {
    const leads = await Promise.all(near.map(async (own) => sign * (await ask({ size: SIZE, komi: 6.5, moves: [...before, [me, own]], visits })).lead))
    const best = Math.max(...leads)
    const loss = Object.fromEntries(near.map((own, i) => [own, Math.round((best - leads[i]!) * 10) / 10]))
    const goods = near.filter((own) => loss[own]! <= good)
    const isClear = near.every((own) => loss[own]! <= good || loss[own]! >= bad)
    return goods.includes(point) && goods.length <= 2 && isClear ? { loss, goods } : null
  }
  // Дешёвый отсев с запасом, потом точная проверка.
  if (!(await judged(1, GOOD, BAD * 0.6))) return
  const sure = await judged(VISITS, GOOD, BAD)
  if (!sure) return
  const { loss, goods } = sure
  const { black, white } = board.stones()
  appendFileSync('.work/form.jsonl', `${JSON.stringify({ form, color: me, black, white, best: point, goods, loss, last: before.at(-1)![1], game, ply })}\n`)
}
for await (const line of lines) {
  at++
  if (at < from) continue
  if (at >= from + count) break
  const [game, sgf] = line.split('\t') as [string, string]
  const moves = [...sgf.matchAll(/;\s*([BW])\[([a-s]{0,2})\]/g)].map(([, color, point]) => [color, point || null] as [Color, Point | null])
  const board = new Board(SIZE)
  const jobs: Promise<void>[] = []
  for (const [ply, [color, point]] of moves.entries()) {
    if (ply > 110) break
    if (ply > 12 && point) {
      const form = formOf(board, point, color)
      if (form) jobs.push(study(game, moves, ply, form))
    }
    if (!board.play({ color, point }).ok) break
  }
  await Promise.all(jobs)
}
console.log(`партии ${from}–${at}, проверено ${tried}`)
process.exit()
