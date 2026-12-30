// Наш бот как программа GTP: его ходы может спросить gtp2ogs или любая доска.
// node packages/engine/check/ogs/gtp.ts kei
import { createInterface } from 'node:readline'
import { Board, type Color, type Point, sideOf } from '@tropa/go'
import { type StyleId, STYLES, think } from '../../src/index.ts'
import { gtpOf, pointOf } from '../katago.ts'

/** Сдаётся, как в приложении. */
const HOPELESS = 0.04
/** Соперник спасовал, а мы впереди: заканчиваем, а не заполняем свою территорию. */
const SURE = 0.9
const world = { random: Math.random, now: () => 0, slice: Infinity, breathe: async () => {} }
const who = (process.argv[2] ?? 'kei') as StyleId
const style = STYLES[who]
if (!style) throw new Error(`Нет такого соперника: ${who}`)

let board = new Board(19)
let komi = 6.5
let hasPassed = false
let log: { color: Color; point: Point | null }[] = []
/** Какие позиции уже были: по китайским правилам OGS возвращаться к ним нельзя (суперко). */
let seen = new Set<string>()
const colorOf = (text = ''): Color => (/^b/i.test(text) ? 'B' : 'W')

function start(size: number): string {
  board = new Board(size)
  hasPassed = false
  log = []
  seen = new Set([board.grid.cells.join('')])
  return ''
}

function played(color: Color, point: Point | null): string {
  if (!board.play({ color, point }).ok) throw new Error('illegal move')
  hasPassed = !point
  log.push({ color, point })
  seen.add(board.grid.cells.join(''))
  return ''
}

/** Вернёт ли ход доску к прежней позиции. */
function repeats(color: Color, point: Point | null): boolean {
  if (!point) return false
  const next = new Board(board.size)
  for (const move of [...log, { color, point }]) if (!next.play(move).ok) return true
  return seen.has(next.grid.cells.join(''))
}

const put = (color: Color, text: string) => played(color, pointOf(text, board.size))

const commands: Record<string, (words: string[]) => string | Promise<string>> = {
  protocol_version: () => '2',
  name: () => `go-rogue ${who}`,
  version: () => '1',
  list_commands: () => Object.keys(commands).join('\n'),
  known_command: ([name = '']) => String(Object.hasOwn(commands, name)),
  boardsize([size]) {
    if (![9, 13, 19].includes(Number(size))) throw new Error('unacceptable size')
    return start(Number(size))
  },
  clear_board: () => start(board.size),
  komi([value]) {
    komi = Number(value)
    return ''
  },
  play: ([color, point = 'pass']) => put(colorOf(color), point),
  set_free_handicap(points) {
    for (const point of points) put('B', point)
    return ''
  },
  async genmove([text]) {
    const color = colorOf(text)
    const thought = await think(board.grid, sideOf(color), { komi, style, ms: 1 }, world)
    if (thought.win < HOPELESS && board.moves > board.size * 3.3) return 'resign'
    // Сам движок суперко не знает: берём следующий по силе ход, а если его нет, пасуем.
    const best = thought.candidates.toSorted((a, b) => b.visits - a.visits)
    const points = [thought.move, ...best.map(({ move }) => move)].map((move) => board.pointOf(move))
    const isOver = hasPassed && thought.win > SURE
    const point = isOver ? null : (points.find((own) => !repeats(color, own)) ?? null)
    played(color, point)
    return gtpOf(point, board.size)
  },
  quit: () => '',
}

for await (const line of createInterface({ input: process.stdin })) {
  const [, id = '', text = ''] = /^\s*(\d*)\s*(.*?)\s*$/.exec(line.replace(/#.*/, ''))!
  if (!text) continue
  const [name = '', ...words] = text.split(/\s+/)
  try {
    const command = Object.hasOwn(commands, name) ? commands[name] : undefined
    if (!command) throw new Error('unknown command')
    process.stdout.write(`=${id} ${await command(words)}\n\n`)
  } catch (error) {
    process.stdout.write(`?${id} ${(error as Error).message}\n\n`)
  }
  if (name === 'quit') break
}
process.exit()
