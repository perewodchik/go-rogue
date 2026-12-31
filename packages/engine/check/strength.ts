// npm run strength [-- партий доска кто/с-кем …]: соперники играют друг с другом, видно, кто сильнее.
// Вместо имени можно написать «goro:400», тогда вариантов будет 400. У сети третьим числом размытие:
// «shizuka:1:0.35» не видит 35% ходов. Четвёртое: с какой уверенности ход виден всегда.
import { fork } from 'node:child_process'
import { availableParallelism } from 'node:os'
import { Board, type Color, otherColor, sideOf } from '@tropa/go'
import { judge, type Style, STYLES, type StyleId, think } from '../src/index.ts'

interface Task {
  pair: string
  games: number
  size: number
}
/** Сколько процессов считают партии: STRENGTH_WORKERS=4 оставит место другим программам. */
const WORKERS = Math.max(1, Number(process.env.STRENGTH_WORKERS) || availableParallelism() - 1)
const KOMI = 6.5
const world = { random: Math.random, now: () => 0, slice: Infinity, breathe: async () => {} }

function readStyle(text: string): Style {
  const [name, visits, blur, alert] = text.split(':')
  const style = STYLES[name as StyleId]
  if (!style) throw new Error(`Нет такого соперника: ${name}`)
  return {
    ...style,
    ...(visits && { visits: Number(visits) }),
    ...(blur && { blur: Number(blur) }),
    ...(alert && { alert: Number(alert) }),
  }
}

/** Кто выиграл: до двух пасов или до безнадёжной позиции. */
async function play(styles: Record<Color, Style>, size: number): Promise<Color> {
  const board = new Board(size)
  let color: Color = 'B'
  while (board.passes < 2 && board.moves < size * size * 1.6) {
    const thought = await think(board.grid, sideOf(color), { komi: KOMI, style: styles[color], ms: 1 }, world)
    if (board.moves > size * 4 && thought.win < 0.05) return otherColor(color)
    board.play({ color, point: board.pointOf(thought.move) })
    color = otherColor(color)
  }
  const { black, white } = judge(board.grid, sideOf(color), 200, Math.random)
  return black > white + KOMI ? 'B' : 'W'
}

async function work({ pair, games, size }: Task): Promise<number> {
  const [one, two] = pair.split('/').map(readStyle)
  let wins = 0
  for (let i = 0; i < games; i++) {
    const mine: Color = i % 2 ? 'B' : 'W'
    const styles = mine === 'B' ? { B: one!, W: two! } : { B: two!, W: one! }
    if ((await play(styles, size)) === mine) wins++
  }
  return wins
}

const ask = (task: Task) =>
  new Promise<number>((done, fail) => {
    const child = fork(import.meta.filename)
    child.once('message', (wins) => done(Number(wins)))
    child.once('error', fail)
    child.once('exit', (code) => code && fail(new Error(`Счётчик остановился: ${code}`)))
    child.send(task)
  })

async function compare(pair: string, games: number, size: number): Promise<void> {
  const each = Math.ceil(games / WORKERS)
  const wins = await Promise.all(Array.from({ length: WORKERS }, () => ask({ pair, games: each, size })))
  const all = each * WORKERS
  const share = wins.reduce((sum, value) => sum + value, 0) / all
  const error = 196 * Math.sqrt((share * (1 - share)) / all)
  const safe = Math.min(1 - 0.5 / all, Math.max(0.5 / all, share))
  const elo = Math.round(400 * Math.log10(safe / (1 - safe)))
  console.log(`${pair}: ${Math.round(share * 100)}% ±${Math.round(error)}, Эло ${elo}, партий ${all}`)
}

if (process.send) {
  process.once(
    'message',
    (task: Task) => void work(task).then((wins) => process.send!(wins, () => process.exit())),
  )
} else {
  const [games = '70', size = '9', ...pairs] = process.argv.slice(2)
  for (const pair of pairs.length ? pairs : ['goro/mika', 'toma/goro', 'fumi/toma'])
    await compare(pair, Number(games), Number(size))
}
