// npm run rank [-- партий доска,доска кто,кто]: чему равен соперник в кю на каждой доске.
// Эталон: игрок заданного ранга из KaTrain (MIT). Он видит случайную часть ходов и берёт из них тот, который
// больше нравится сети KataGo. Чем слабее ранг, тем меньше ходов он видит. Нужен KataGo, см. README.
// Партии копятся в .work/rank.jsonl, прерванный замер продолжается. Итог в docs/architecture/06-strength.md.
import { type ChildProcess, fork, spawn } from 'node:child_process'
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { availableParallelism } from 'node:os'
import { resolve } from 'node:path'
import { createInterface } from 'node:readline'
import { Board, type Color, otherColor, type Point, pointAt, sideOf } from '@tropa/go'
import { type StyleId, STYLES, think } from '../src/index.ts'

const HOME = resolve(import.meta.dirname, '../../../apps/server/katago')
const PROGRAM = process.env.TROPA_KATAGO ?? resolve(HOME, 'bin/katago')
const MODEL = process.env.TROPA_KATAGO_MODEL ?? resolve(HOME, 'model.bin.gz')
const WORK = resolve(import.meta.dirname, '../../../.work')
const LOG = resolve(WORK, 'rank.jsonl')
const WORKERS = Math.max(1, Number(process.env.STRENGTH_WORKERS) || availableParallelism() - 2)
const KOMI = 6.5
const LETTERS = 'ABCDEFGHJKLMNOPQRST'

interface Task {
  bot: StyleId
  size: number
  /** Ранг эталона: 15 это 15 кю, 0 первый дан. */
  kyu: number
  color: Color
}
interface Done extends Task {
  won: boolean
  moves: number
  why: 'счёт' | 'сдался'
}
interface Question {
  id: number
  size: number
  moves: [Color, Point | null][]
  /** Один вариант: нужна только оценка сети. */
  visits: number
}
interface Answer {
  policy: number[]
  lead: number
}

const ask = (() => {
  let last = 0
  const waiting = new Map<number, (answer: Answer) => void>()
  process.on('message', (message: { id?: number } & Answer) => {
    if (message.id === undefined) return
    waiting.get(message.id)?.(message)
    waiting.delete(message.id)
  })
  return (question: Omit<Question, 'id'>) =>
    new Promise<Answer>((done) => {
      waiting.set(++last, done)
      process.send!({ ...question, id: last })
    })
})()

/** Сколько ходов видит игрок такого ранга. Числа из KaTrain, core/ai.py, RankStrategy. */
export function seenMoves(kyu: number, size: number, legal: number): number {
  const all = size * size
  const share = legal / all
  const plain = 0.063015 + (0.7624 * all) / 10 ** (-0.05737 * kyu + 1.9482)
  const bend = 3.002 * share * share - share - 0.034889 * kyu - 0.5097
  const rank = (0.3931 + 0.6559 * share * Math.exp(-(bend ** 2)) - 0.01093 * kyu) * plain
  return Math.max(1, Math.round(legal / (1.31165 * (rank + 1) - 0.082653)))
}

function rankedMove(policy: number[], size: number, kyu: number): Point | null {
  const pass = policy.at(-1)!
  const legal = policy.slice(0, -1).flatMap((value, at) => (value > 0 ? [{ value, at }] : []))
  const sorted = [...legal, { value: pass, at: -1 }].sort((a, b) => b.value - a.value)
  const name = (at: number) => (at < 0 ? null : pointAt(at % size, Math.floor(at / size)))
  const [first, second] = sorted
  const obvious = 0.8 * (1 - (0.5 * (size * size - legal.length)) / (size * size))
  const oneOfTwo = 0.85 + Math.max(0, 0.02 * (kyu - 8))
  const isPassNear = sorted.slice(0, 5).some(({ at }) => at < 0)
  if (isPassNear || first!.value > obvious || first!.value + (second?.value ?? 0) > oneOfTwo)
    return name(first!.at)
  const seen = seenMoves(kyu, size, legal.length)
  for (let i = 0; i < Math.min(seen, legal.length); i++) {
    const j = i + Math.floor(Math.random() * (legal.length - i))
    ;[legal[i], legal[j]] = [legal[j]!, legal[i]!]
  }
  const best = legal.slice(0, seen).reduce((a, b) => (b.value > a.value ? b : a))
  return name(best.value < pass ? first!.at : best.at)
}

const world = { random: Math.random, now: () => 0, slice: Infinity, breathe: async () => {} }

/** Соперник сдаётся, как в приложении. Затянувшуюся партию судит KataGo. */
async function play({ bot, size, kyu, color: mine }: Task): Promise<Omit<Done, keyof Task>> {
  const board = new Board(size)
  const moves: [Color, Point | null][] = []
  let color: Color = 'B'
  while (board.passes < 2 && board.moves < size * size * 0.85) {
    let point: Point | null
    if (color === mine) {
      const thought = await think(board.grid, sideOf(color), { komi: KOMI, style: STYLES[bot], ms: 1 }, world)
      if (thought.win < 0.04 && board.moves > size * 3.3)
        return { won: false, moves: board.moves, why: 'сдался' }
      point = board.pointOf(thought.move)
    } else {
      point = rankedMove((await ask({ size, moves, visits: 1 })).policy, size, kyu)
      if (point && board.refusal(color, point) !== null) point = null
    }
    board.play({ color, point })
    moves.push([color, point])
    color = otherColor(color)
  }
  const { lead } = await ask({ size, moves, visits: 60 })
  return { won: mine === 'B' ? lead > 0 : lead < 0, moves: board.moves, why: 'счёт' }
}

/** Один KataGo на всех. */
function startKatago(): (question: Question) => Promise<Answer> {
  mkdirSync(WORK, { recursive: true })
  const config = resolve(WORK, 'rank.cfg')
  writeFileSync(
    config,
    'logDir = .work/katago-logs\nnumAnalysisThreads = 24\nnumSearchThreadsPerAnalysisThread = 1\n' +
      'nnMaxBatchSize = 32\nreportAnalysisWinratesAs = BLACK\n',
  )
  const program = existsSync(PROGRAM) ? PROGRAM : `${PROGRAM}.exe`
  const child = spawn(program, ['analysis', '-config', config, '-model', MODEL], {
    stdio: ['pipe', 'pipe', 'ignore'],
  })
  process.on('exit', () => child.kill())
  child.on('exit', (code) => {
    throw new Error(`KataGo остановился: ${code}`)
  })
  let last = 0
  const waiting = new Map<string, (answer: Answer) => void>()
  createInterface({ input: child.stdout }).on('line', (line) => {
    const { id, error, policy, rootInfo } = JSON.parse(line)
    if (error) throw new Error(`KataGo: ${error}`)
    waiting.get(id)?.({ policy, lead: rootInfo.scoreLead })
    waiting.delete(id)
  })
  return ({ size, moves, visits }) =>
    new Promise((done) => {
      const id = String(++last)
      waiting.set(id, done)
      const gtp = (point: Point | null) =>
        point ? LETTERS[point.charCodeAt(0) - 97]! + (size - (point.charCodeAt(1) - 97)) : 'pass'
      const question = {
        id,
        boardXSize: size,
        boardYSize: size,
        moves: moves.map(([color, point]) => [color, gtp(point)]),
        initialPlayer: 'B',
        komi: KOMI,
        rules: { ko: 'SIMPLE', scoring: 'AREA', tax: 'NONE', suicide: false, whiteHandicapBonus: '0' },
        maxVisits: visits,
        includePolicy: true,
      }
      child.stdin.write(`${JSON.stringify(question)}\n`)
    })
}

/**
 * Ранг эталона, с которым выходит поровну, и его разброс. Больше 40 кю не ищем: эталон слабее 30 кю
 * уже ходит почти наугад.
 */
function fit(games: readonly Pick<Done, 'kyu' | 'won'>[]): { kyu: number; spread: number } {
  const chances: [kyu: number, chance: number][] = []
  for (let kyu = 40; kyu >= -8; kyu -= 0.1) {
    const chance = games.reduce((sum, game) => {
      const gap = (game.won ? -1 : 1) * (game.kyu - kyu)
      return sum - Math.log1p(Math.exp(gap * PER_KYU))
    }, 0)
    chances.push([kyu, chance])
  }
  const top = Math.max(...chances.map(([, chance]) => chance))
  const weights = chances.map(([kyu, chance]) => [kyu, Math.exp(chance - top)] as const)
  const all = weights.reduce((sum, [, weight]) => sum + weight, 0)
  const kyu = weights.reduce((sum, [at, weight]) => sum + at * weight, 0) / all
  const spread = weights.reduce((sum, [at, weight]) => sum + (at - kyu) ** 2 * weight, 0) / all
  return { kyu, spread: Math.sqrt(spread) }
}

/** Насколько один кю эталона меняет исход: при таком числе партии на 9×9 и 13×13 объясняются лучше всего. */
const PER_KYU = 0.25
/** Откуда начинать, пока партий мало. */
const GUESS: [StyleId, number][] = [
  ['mika', 30],
  ['goro', 30],
  ['toma', 25],
  ['fumi', 22],
  ['ryoko', 21],
  ['enso', 20],
  ['zheng', 18],
  ['soyun', 17],
  ['kei', 15],
  ['aoi', 13],
  ['viktor', 12],
  ['shizuka', 11],
  ['lin', 10],
  ['leon', 10],
  ['arata', 9],
]

function readLog(): Done[] {
  if (!existsSync(LOG)) return []
  const lines = readFileSync(LOG, 'utf8').split('\n').filter(Boolean)
  return lines.map((line) => JSON.parse(line) as Done)
}

async function main(): Promise<void> {
  const [count = '40', sizes = '9,13,19', bots = GUESS.map(([bot]) => bot).join(',')] = process.argv.slice(2)
  const katago = startKatago()
  const games = readLog()
  const gamesOf = ({ bot, size }: Pick<Task, 'bot' | 'size'>) =>
    games.filter((game) => game.bot === bot && game.size === size)
  const pairs = sizes
    .split(',')
    .flatMap((size) => bots.split(',').map((bot) => ({ bot: bot as StyleId, size: Number(size) })))
  const planned = new Map(pairs.map((pair) => [pair, gamesOf(pair).length]))
  const next = (): Task | null => {
    const pair = pairs.find((pair) => planned.get(pair)! < Number(count))
    if (!pair) return null
    const n = planned.get(pair)!
    planned.set(pair, n + 1)
    const own = gamesOf(pair)
    const kyu = own.length < 6 ? new Map(GUESS).get(pair.bot)! : fit(own).kyu
    // Вокруг оценки: так видно и её, и крутизну.
    const aside = [0, 3, -3, 1, -1][n % 5]!
    return { ...pair, kyu: Math.min(30, Math.max(-2, Math.round(kyu + aside))), color: n % 2 ? 'B' : 'W' }
  }
  const run = (): Promise<void> =>
    new Promise((done, fail) => {
      const child: ChildProcess = fork(import.meta.filename, { env: { ...process.env, RANK_WORKER: '1' } })
      const give = () => {
        const task = next()
        if (task) child.send({ task })
        else child.kill()
      }
      child.on('message', (message: { done?: Done } & Question) => {
        if (!message.done)
          return void katago(message).then(
            (answer) => child.connected && child.send({ ...answer, id: message.id }),
          )
        games.push(message.done)
        appendFileSync(LOG, `${JSON.stringify(message.done)}\n`)
        give()
      })
      child.once('error', fail)
      child.once('exit', () => done())
      give()
    })
  await Promise.all(Array.from({ length: WORKERS }, run))
  for (const pair of pairs) {
    const own = gamesOf(pair)
    const { kyu, spread } = fit(own)
    const result = `${kyu.toFixed(1)} кю ±${(2 * spread).toFixed(1)}, партий ${own.length}`
    console.log(`${pair.bot} ${pair.size}×${pair.size}: ${result}`)
  }
  process.exit()
}

if (process.env.RANK_WORKER)
  process.on('message', async ({ task }: { task?: Task }) => {
    if (task) process.send!({ done: { ...task, ...(await play(task)) } })
  })
else await main()
