// Готовит новые задачи: node curriculum/cho/find.ts 201-500 [секунд на задачу] [процессов] [again]
// Процесс занимает до полугигабайта: больше двух сразу только через find-guarded.sh, он следит за памятью.
// Позиции берёт из .work/cho-900.json: номер, чёрные, белые. Цель и настройки перебора находит сам.
// Итог копится в .work/cho-found2.jsonl: прервали, продолжит с того же места.
//
// again: второй проход по тем, что не сошлись. Времени дайте больше.
//
// Задача годится, если без первого хода чёрных выходит хуже, верных ходов не больше трёх,
// и в области пошире они те же.
import { spawn } from 'node:child_process'
import { appendFileSync, existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { type Move, replay } from '../../packages/go/src/index.ts'
import { goodInWide, type Guess, guesses, isPlausible, type Setup } from './guess.ts'
import { pack, type Packed, solve, type Source, type Tune } from './solve.ts'
import { TooHard } from './solver.ts'
import type { Answer } from './tree.ts'

const LOG = '.work/cho-found2.jsonl'
const MOST_GOOD = 3
const isAgain = process.argv.at(-1) === 'again'
export type Outcome = { n: number; source: Source; good: string[]; answer: Packed } | { n: number; why: string }

/**
 * Сколько позиций перебрать на один вопрос, прежде чем сдаться. Сначала все догадки быстро: за неверной
 * можно просидеть всё время и не дойти до верной. Потом те, на которые не хватило.
 */
const LIMITS = [1_500_000, 60_000_000]
/** Где идёт бой. Сначала поуже: где хватает, там ответы короче. */
const AREAS: Tune[] = [{}, { weak: 2 }, { reach: 4 }, { reach: 4, weak: 2 }]

function attempt(n: number, setup: Setup): Outcome {
  let left = guesses(setup).flatMap((guess) => AREAS.map((area) => ({ guess, area })))
  const reasons: string[] = []
  for (const limit of LIMITS) {
    const hard: typeof left = []
    const unlikely = new Set<Guess>()
    for (const one of left) {
      const { guess, area } = one
      if (unlikely.has(guess)) continue
      const name = `${guess.goal} ${guess.stones.length} ${JSON.stringify(area)}`
      try {
        if (!isPlausible(guess, setup, undefined, limit)) {
          unlikely.add(guess)
          throw new Error('не похоже')
        }
        return check(n, setup, one, limit)
      } catch (error) {
        if (error instanceof TooHard) hard.push(one)
        else reasons.push(`${name}: ${(error as Error).message}`)
      }
    }
    left = hard
  }
  reasons.push(...left.map(({ guess, area }) => `${guess.goal} ${guess.stones.length} ${JSON.stringify(area)}: трудно`))
  return { n, why: reasons.join('; ') || 'никто не окружён' }
}

function check(n: number, setup: Setup, { guess, area }: { guess: Guess; area: Tune }, limit: number): Outcome {
  const { goal, stones } = guess
  const own = goal === 'kill' ? setup.white : setup.black
  const tune = { ...(stones.length !== own.length && { stones: stones.join(' ') }), ...area }
  const [black, white] = [setup.black.join(' '), setup.white.join(' ')]
  const source: Source = { n, goal, black, white, ...(Object.keys(tune).length && { tune }) }
  const built = solve(source, limit)
  const good = Object.entries(built.turns[0]!.moves).flatMap(([move, own]) => (own.good ? [move] : []))
  if (good.length > MOST_GOOD || good.includes('else')) throw new Error(`верных ходов много: ${good.join()}`)
  const wide = goodInWide(guess, setup, built.worth, limit)
  if (wide !== good.sort().join()) throw new Error(`неустойчиво: ${good.join()} и ${wide}`)
  const answer = pack(built)
  const broken = brokenReply(source, answer)
  if (broken) throw new Error(`ответ невозможен: ${broken}`)
  return { n, source, good, answer }
}

/** Ход мимо боя, на который записанный ответ белых на доске невозможен. То же проверяет tests/unit/life.test.ts. */
function brokenReply({ black, white }: Source, { turns }: Packed): string | null {
  const setup = { size: 19, black: black.split(' '), white: white.split(' ') }
  const go = (moves: Move[], at: number): string | null => {
    const board = replay(setup, moves)
    const turn = turns[at] as Record<string, Answer>
    const listed = new Set(Object.keys(turn).flatMap((points) => points.split(' ')))
    const reply = Object.entries(turn).find(([points]) => points.split(' ').includes('else'))![1].reply
    for (const point of reply ? board.points() : []) {
      if (board.at(point) || listed.has(point) || board.refusal('B', point)) continue
      const after = board.copy()
      after.play({ color: 'B', point })
      if (after.refusal('W', reply!)) return [...moves.map((move) => move.point), point, reply].join(' ')
    }
    for (const [points, { good, next, reply }] of Object.entries(turn))
      for (const point of good && next !== undefined ? points.split(' ') : []) {
        const own = { color: 'B', point: point === 'else' ? null : point } as const
        const broken = go([...moves, own, { color: 'W', point: reply ?? null }], next!)
        if (broken) return broken
      }
    return null
  }
  return go([], 0)
}

function run(n: number, seconds: number): Promise<Outcome> {
  return new Promise((done) => {
    const args = ['--max-old-space-size=1000', fileURLToPath(import.meta.url), '--one', `${n}`]
    const child = spawn(process.execPath, args, { stdio: ['ignore', 'pipe', 'ignore'] })
    const timer = setTimeout(() => child.kill(), seconds * 1000)
    let text = ''
    child.stdout.on('data', (part: Buffer) => (text += part.toString()))
    child.on('close', (code) => {
      clearTimeout(timer)
      done(code === 0 ? (JSON.parse(text) as Outcome) : { n, why: 'не успел' })
    })
  })
}

const all = JSON.parse(readFileSync('.work/cho-900.json', 'utf8')) as Record<string, [string[], string[]]>
const [first, second, third] = process.argv.slice(2)
if (first === '--one') {
  const [black, white] = all[second!]!
  process.stdout.write(JSON.stringify(attempt(Number(second), { black, white })))
} else {
  const [from, to] = first!.split('-').map(Number) as [number, number]
  const known = existsSync(LOG) ? readFileSync(LOG, 'utf8').trim().split('\n') : []
  const outcomes = known.map((line) => JSON.parse(line) as Outcome)
  // Второй проход считает всё, чего ещё нет ни в сборнике, ни среди найденного.
  const own = JSON.parse(readFileSync(new URL('problems.json', import.meta.url), 'utf8')) as Source[]
  const done = new Set([...own.filter(({ skip }) => !skip), ...outcomes.filter((one) => 'source' in one || !isAgain)].map(({ n }) => n))
  const queue = Array.from({ length: to - from + 1 }, (_, i) => from + i).filter((n) => !done.has(n))
  const work = async () => {
    for (let n = queue.shift(); n; n = queue.shift())
      appendFileSync(LOG, `${JSON.stringify(await run(n, Number(second ?? 90)))}\n`)
  }
  await Promise.all(Array.from({ length: Number(third ?? 2) }, work))
}
