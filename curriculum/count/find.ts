// Доигранные позиции для шага «Назовите счёт»: node curriculum/count/find.ts <сколько взять> <какие партии, 0–6>
//
// Берёт партии, которые люди досчитали до конца, и снимает мёртвые камни так, как их видит KataGo.
// Верим счёту, только если территория, пленники и коми дают ровно тот итог, что записан в партии.
// Итог в .work/count.jsonl.
import { appendFileSync, createReadStream, writeFileSync } from 'node:fs'
import { createInterface } from 'node:readline'
import { createGunzip } from 'node:zlib'
import { Board, blocksOf, type Color, coordsOf, type Point, sumUp } from '../../packages/go/src/index.ts'
import { MODEL } from '../../packages/engine/check/katago.ts'
import { type Moves, start } from '../kata.ts'

const SIZE = 19
const OUT = '.work/count.jsonl'
const want = Number(process.argv[2] ?? 16)
/** Из каждых семи партий берём одну. Другая доля находит новое и дописывает к прежнему. */
const share = Number(process.argv[3] ?? 0)
const look = start(MODEL)
const dropped: Record<string, number> = {}
const drop = (why: string) => void (dropped[why] = (dropped[why] ?? 0) + 1)

const tag = (sgf: string, name: string) => new RegExp(`${name}\\[([^\\]]*)\\]`).exec(sgf)?.[1] ?? ''

async function study(name: string, sgf: string): Promise<boolean> {
  const result = /^([BW])\+(\d+(?:\.\d+)?)$/.exec(tag(sgf, 'RE'))
  const komi = Number(tag(sgf, 'KM'))
  if (!result || ![5.5, 6.5].includes(komi) || /;?A[BW]\[|HA\[[1-9]/.test(sgf)) return false
  const margin = (result[1] === 'B' ? 1 : -1) * Number(result[2])
  if (Math.abs(margin) > 16) return false
  const moves: Moves = [...sgf.matchAll(/;([BW])\[([a-s]{2}|tt|)\]/g)].map(([, color, point]) => [color as Color, !point || point === 'tt' ? null : point])
  const board = new Board(SIZE)
  const prisoners: Record<Color, number> = { B: 0, W: 0 }
  for (const [color, point] of moves) {
    const before = board.stones()
    if (!board.play({ color, point }).ok) return false
    const after = board.stones()
    const [foes, left] = color === 'B' ? [before.white, after.white] : [before.black, after.black]
    prisoners[color] += foes.length - left.length
  }
  const { own } = await look(moves, 24)
  const at = (point: Point) => {
    const [x, y] = coordsOf(point)
    return own[y * SIZE + x]!
  }
  const { black, white } = board.stones()
  if ([...black, ...white].some((point) => Math.abs(at(point)) < 0.8)) return drop('неясные камни'), false
  const deadBlack = black.filter((point) => at(point) < 0)
  const deadWhite = white.filter((point) => at(point) > 0)
  board.remove([...deadBlack, ...deadWhite])
  prisoners.B += deadWhite.length
  prisoners.W += deadBlack.length
  const known = { prisoners, komi }
  const sums = sumUp(board, 'territory', known)
  if (sums.B.all - sums.W.all !== margin) return drop('счёт не сошёлся'), false
  const blocks = blocksOf(board, 'territory')
  // Ничьих пунктов почти нет: иначе непонятно, что считать, а что пропустить.
  const neutral = SIZE * SIZE - black.length - white.length + deadBlack.length + deadWhite.length - sums.B.land - sums.W.land
  if (neutral > 4) return drop('ничьи пункты'), false
  if (blocks.some(({ color, points }) => points.some((point) => at(point) * (color === 'B' ? 1 : -1) < 0.8))) return drop('чужая земля'), false
  const stones = board.stones()
  appendFileSync(OUT, `${JSON.stringify({ name, neutral, black: stones.black, white: stones.white, count: known, B: sums.B.all, W: sums.W.land + prisoners.W, margin, blocks: blocks.length, big: blocks.filter(({ points }) => points.length > 3).length, dead: deadBlack.length + deadWhite.length })}\n`)
  return true
}

if (!share) writeFileSync(OUT, '')
let found = 0
let seen = 0
const lines = createInterface({ input: createReadStream('.work/sources/jgdb-games.txt.gz').pipe(createGunzip()) })
for await (const line of lines) {
  if (seen++ % 7 !== share) continue
  const [name = '', sgf = ''] = line.split('\t')
  if (await study(name, sgf)) found++
  if (found >= want) break
}
console.log(JSON.stringify({ found, seen, dropped }))
process.exit()
