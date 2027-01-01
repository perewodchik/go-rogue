// Готовит новые задачи: node curriculum/cho/find.ts 201-500 [секунд на задачу] [процессов] [again]
// Позиции берёт из .work/cho-900.json: номер, чёрные, белые. Цель и настройки перебора находит сам.
// Итог копится в .work/cho-found.jsonl: прервали, продолжит с того же места.
//
// again: второй проход по тем, что не сошлись. Он глубже и дольше: в большом глазу камни снимают много ходов.
//
// Задача годится, если без первого хода чёрных выходит хуже, верных ходов не больше трёх,
// и в области пошире они те же.
import { spawn } from 'node:child_process'
import { appendFileSync, existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { goodInWide, guesses, isPlausible, type Setup } from './guess.ts'
import { pack, type Packed, solve, type Source, type Tune } from './solve.ts'

const LOG = '.work/cho-found.jsonl'
const MOST_GOOD = 3
export type Outcome = { n: number; source: Source; good: string[]; answer: Packed } | { n: number; why: string }

/** Сначала быстрее, потом глубже. */
const QUICK: Tune[] = [{}, { weak: 2 }]
const DEEP = 51
const isDeep = process.argv.at(-1) === 'again'

function attempt(n: number, setup: Setup): Outcome {
  const reasons: string[] = []
  const [black, white] = [setup.black.join(' '), setup.white.join(' ')]
  for (const guess of guesses(setup)) {
    const { goal, stones } = guess
    const name = `${goal} ${stones.length}`
    if (!isPlausible(guess, setup, undefined, isDeep ? DEEP : undefined)) {
      reasons.push(`${name}: не похоже`)
      continue
    }
    const own = goal === 'kill' ? setup.white : setup.black
    const base: Tune = stones.length === own.length ? {} : { stones: stones.join(' ') }
    for (const extra of isDeep ? [{ deep: DEEP }] : QUICK)
      try {
        const tune = { ...base, ...extra }
        const source: Source = { n, goal, black, white, ...(Object.keys(tune).length && { tune }) }
        const built = solve(source)
        const good = Object.entries(built.turns[0]!.moves).flatMap(([move, own]) => (own.good ? [move] : []))
        if (good.length > MOST_GOOD || good.includes('else')) throw new Error('верных ходов много')
        const wide = goodInWide(guess, setup, built.worth, isDeep ? DEEP : undefined)
        if (wide !== good.sort().join()) throw new Error(`неустойчиво: ${good.join()} и ${wide}`)
        return { n, source, good, answer: pack(built) }
      } catch (error) {
        reasons.push(`${name}, ${JSON.stringify(extra)}: ${(error as Error).message}`)
      }
  }
  return { n, why: reasons.join('; ') || 'никто не окружён' }
}

function run(n: number, seconds: number): Promise<Outcome> {
  return new Promise((done) => {
    const args = ['--max-old-space-size=3000', fileURLToPath(import.meta.url), '--one', `${n}`, ...(isDeep ? ['again'] : [])]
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
  const done = new Set([...own, ...outcomes.filter((one) => 'source' in one || !isDeep)].map(({ n }) => n))
  const queue = Array.from({ length: to - from + 1 }, (_, i) => from + i).filter((n) => !done.has(n))
  const work = async () => {
    for (let n = queue.shift(); n; n = queue.shift())
      appendFileSync(LOG, `${JSON.stringify(await run(n, Number(second ?? 90)))}\n`)
  }
  await Promise.all(Array.from({ length: Number(third ?? 4) }, work))
}
