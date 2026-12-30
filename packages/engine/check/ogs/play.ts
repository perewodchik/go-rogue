// Одна партия замера: наш бот и бот OGS или два бота одного рода. Работает в отдельном процессе.
import { spawn } from 'node:child_process'
import { createInterface } from 'node:readline'
import { Board, type Color, otherColor, type Point, pointAt, sideOf } from '@tropa/go'
import { type StyleId, styleOn, think } from '../../src/index.ts'
import { type Answer, gtpOf, pointOf, type Question } from '../katago.ts'
import { ANCHORS, GNUGO, isAnchor, type PlayerId } from './players.ts'

export const KOMI = 6.5
/** Соперник сдаётся, как в приложении. */
const HOPELESS = 0.04
const world = { random: Math.random, now: () => 0, slice: Infinity, breathe: async () => {} }

export interface Task {
  size: number
  black: PlayerId
  white: PlayerId
}
export interface Played {
  winner: Color
  /** null: проигравший сдался. */
  margin: number | null
  moves: (Point | null)[]
}
type Ask = (question: Omit<Question, 'komi'>) => Promise<Answer>
type Log = [Color, Point | null][]
interface Player {
  /** undefined: сдаётся. */
  move(board: Board, color: Color, log: Log): Promise<Point | null | undefined>
  close?(): void
}

function ourBot(id: StyleId, size: number): Player {
  const style = styleOn(id, size)
  return {
    async move(board, color) {
      const thought = await think(board.grid, sideOf(color), { komi: KOMI, style, ms: 1 }, world)
      if (thought.win < HOPELESS && board.moves > board.size * 3.3) return undefined
      return board.pointOf(thought.move)
    },
  }
}

/** Раньше этого боты humanlike-kata на OGS не сдаются: доля ходов от числа пунктов. */
const FIRST_RESIGN = 0.56
/** Раньше этого не бывает, чтобы на доске всё было поделено. */
const FIRST_PASS = 0.4
/** Столько своих ходов подряд партия должна быть безнадёжной. */
const PATIENCE = 3

/**
 * Ходит как боты humanlike-kata на OGS: выбирает ход случайно, с той долей, которую ему даёт сеть.
 * Пасует и сдаётся по совету обычной сети, как они. Сверено с их партиями: docs/architecture/06-strength.md.
 */
function humanLike(profile: string, size: number, ask: Ask): Player {
  const area = size * size
  const hopeless = Math.min(40, area * 0.35)
  let bad = 0
  return {
    async move(board, color, log) {
      const isLate = board.moves > area * FIRST_PASS
      const [{ policy }, sober] = await Promise.all([
        ask({ size, moves: log, visits: 1, profile }),
        isLate ? ask({ size, moves: log, visits: 1 }) : null,
      ])
      if (sober) {
        bad = (color === 'B' ? sober.lead : -sober.lead) < -hopeless ? bad + 1 : 0
        if (bad >= PATIENCE && board.moves > area * FIRST_RESIGN) return undefined
        if (sober.policy.every((value) => value <= sober.policy.at(-1)!)) return null
      }
      const free = policy.slice(0, -1).flatMap((value, at) => {
        const point = pointAt(at % size, Math.floor(at / size))
        return value > 0 && board.refusal(color, point) === null ? [{ value, point }] : []
      })
      if (!free.length) return null
      let left = Math.random() * free.reduce((sum, { value }) => sum + value, 0)
      return (free.find(({ value }) => (left -= value) <= 0) ?? free.at(-1)!).point
    },
  }
}

function gnuGo(size: number): Player {
  const seed = 1 + Math.floor(Math.random() * 1e9)
  const child = spawn(GNUGO, ['--mode', 'gtp', '--level', '10', '--chinese-rules', '--seed', `${seed}`], {
    stdio: ['pipe', 'pipe', 'ignore'],
  })
  const waiting: { done(answer: string): void; fail(error: Error): void }[] = []
  const stop = (error: Error) => waiting.splice(0).forEach(({ fail }) => fail(error))
  child.on('error', stop)
  child.on('exit', (code) => stop(new Error(`GNU Go остановился: ${code}`)))
  createInterface({ input: child.stdout }).on('line', (line) => {
    if (line.startsWith('?')) stop(new Error(`GNU Go: ${line}`))
    else if (line.startsWith('=')) waiting.shift()?.done(line.slice(1).trim())
  })
  const say = (text: string) =>
    new Promise<string>((done, fail) => {
      waiting.push({ done, fail })
      child.stdin.write(`${text}\n`)
    })
  const ready = Promise.all([say(`boardsize ${size}`), say('clear_board'), say(`komi ${KOMI}`)])
  let heard = 0
  return {
    async move(_, color, log) {
      await ready
      for (const [who, point] of log.slice(heard)) await say(`play ${who} ${gtpOf(point, size)}`)
      const answer = await say(`genmove ${color}`)
      heard = log.length + 1
      return /^resign$/i.test(answer) ? undefined : pointOf(answer, size)
    },
    close: () => void child.kill(),
  }
}

function sit(id: PlayerId, size: number, ask: Ask): Player {
  if (!isAnchor(id)) return ourBot(id, size)
  const anchor = ANCHORS[id]
  return 'profile' in anchor ? humanLike(anchor.profile, size, ask) : gnuGo(size)
}

/** Партия до двух пасов или до сдачи. Счёт подводит обычная, сильная сеть KataGo. */
export async function play({ size, black, white }: Task, ask: Ask): Promise<Played> {
  const board = new Board(size)
  const log: Log = []
  const points = () => log.map(([, point]) => point)
  const players = { B: sit(black, size, ask), W: sit(white, size, ask) }
  let color: Color = 'B'
  try {
    while (board.passes < 2 && board.moves < size * size * 1.3) {
      const point = await players[color].move(board, color, log)
      if (point === undefined) return { winner: otherColor(color), margin: null, moves: points() }
      const { ok } = board.play({ color, point })
      if (!ok) throw new Error(`Ход не по правилам: ${color === 'B' ? black : white} ${point}`)
      log.push([color, point])
      color = otherColor(color)
    }
  } finally {
    players.B.close?.()
    players.W.close?.()
  }
  // Без пасов в конце: сеть должна оценить доску, а не решить, что партия уже кончилась.
  let end = log.length
  while (end && log[end - 1]![1] === null) end--
  const { lead } = await ask({ size, moves: log.slice(0, end), visits: 60 })
  return { winner: lead > 0 ? 'B' : 'W', margin: Math.floor(Math.abs(lead)) + 0.5, moves: points() }
}
