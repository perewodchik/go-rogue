// Партии 9×9 для курса «Конец партии»: node curriculum/endgame/selfplay.ts <секунд> <зерно>
//
// KataGo играет сама с собой по японским правилам. Первые ходы выбираем случайно из неплохих, чтобы партии были разными,
// дальше лучший ход. Вместе с ходом пишем, чей каждый пункт: так видно мёртвые камни. Итог дописываем в .work/end-games.jsonl.
import { appendFileSync } from 'node:fs'
import { Board, type Color, type Point } from '../../packages/go/src/index.ts'
import { start } from './kata.ts'

const SIZE = 9
const OPENING = 8
const [seconds = 55, seed = 1] = process.argv.slice(2).map(Number)
const end = Date.now() + seconds * 1000
let state = seed * 7919
const random = () => (state = (state * 48271) % 2147483647) / 2147483647
const look = start()
let count = 0

async function play(): Promise<void> {
  const moves: [Color, Point | null][] = []
  const owns: string[] = []
  const board = new Board(SIZE)
  while (moves.length < 90) {
    const color = moves.length % 2 ? 'W' : 'B'
    const { infos, own } = await look({ size: SIZE, black: [], white: [] }, 'B', moves, moves.length < OPENING ? 12 : 5, 6.5)
    // Одна цифра на пункт: 0 точно белых, 9 точно чёрных.
    owns.push(own.map((value) => Math.min(9, Math.floor((value + 1) * 5))).join(''))
    const sign = color === 'B' ? 1 : -1
    const best = infos[0]!
    const fine = infos.filter(({ lead }) => (best.lead - lead) * sign < 1.5)
    const { point } = moves.length < OPENING ? fine[Math.floor(random() * fine.length)]! : best
    if (!board.play({ color, point }).ok) return
    moves.push([color, point])
    if (!point && moves.at(-2)?.[1] === null) break
  }
  appendFileSync('.work/end-games.jsonl', `${JSON.stringify({ moves: moves.map(([, point]) => point), owns })}\n`)
  count++
}
await Promise.all(Array.from({ length: 24 }, async () => { while (Date.now() < end) await play() }))
console.log('партий', count)
process.exit()
