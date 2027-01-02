// Готовит новые задачи: node curriculum/cho/find.ts 201-500 [секунд на задачу] [процессов] [again]
// Процесс занимает до полутора гигабайт: больше двух сразу только через find-guarded.sh, он следит за памятью.
// Позиции берёт из .work/cho-900.json: номер, чёрные, белые. Цель и настройки перебора находит search.ts.
// Итог копится в .work/cho-found2.jsonl: прервали, продолжит с того же места.
// Что успели выяснить о трудной задаче, лежит в .work/night/<номер>.txt.
//
// again: ещё проход по тем, что не сошлись. Времени дайте больше. Где все догадки проверены до конца (isFinal), не повторяет.
//
// Задача годится, если без первого хода чёрных выходит хуже, верных ходов не больше трёх,
// и в области пошире они те же. Если есть .work/night/kata.json (его пишет hints.ts), верный ход сверяем с KataGo.
import { spawn } from 'node:child_process'
import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import type { Setup } from './guess.ts'
import { search } from './search.ts'
import { pack, type Packed, type Source } from './solve.ts'

const LOG = '.work/cho-found2.jsonl'
const NOTES = '.work/night'
const HINTS = `${NOTES}/kata.json`
const isAgain = process.argv.at(-1) === 'again'
export type Outcome = { n: number; source: Source; good: string[]; answer: Packed; doubt?: string } | { n: number; why: string; isFinal?: boolean }
/** Что думает KataGo: лучшие ходы и камни, которые от первого хода зависят. */
type Seen = { moves: [string, number, number][]; black: string[]; white: string[] }

function attempt(n: number, setup: Setup): Outcome {
  const seen = existsSync(HINTS) ? (JSON.parse(readFileSync(HINTS, 'utf8')) as Record<string, Seen>)[n] : undefined
  const note = (text: string) => appendFileSync(`${NOTES}/${n}.txt`, `${text}\n`)
  const found = search({ setup, note, ...(seen && { likely: [...seen.black, ...seen.white] }) })
  if (typeof found === 'string') return { n, why: found, isFinal: !found.includes('трудно') }
  const { goal, tune, good, built } = found
  const source: Source = { n, goal, black: setup.black.join(' '), white: setup.white.join(' '), ...(Object.keys(tune).length && { tune }) }
  const best = seen?.moves[0]?.[0]
  return { n, source, good, answer: { ...pack(built), n }, ...(best && !good.includes(best) && { doubt: `KataGo ходит ${best}` }) }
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

mkdirSync(NOTES, { recursive: true })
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
  const done = new Set([...own.filter(({ skip }) => !skip), ...outcomes.filter((one) => 'source' in one || !isAgain || one.isFinal)].map(({ n }) => n))
  const queue = Array.from({ length: to - from + 1 }, (_, i) => from + i).filter((n) => !done.has(n))
  const work = async () => {
    for (let n = queue.shift(); n; n = queue.shift())
      appendFileSync(LOG, `${JSON.stringify(await run(n, Number(second ?? 90)))}\n`)
  }
  await Promise.all(Array.from({ length: Number(third ?? 2) }, work))
}
