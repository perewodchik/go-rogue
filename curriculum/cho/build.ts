// Собирает деревья ответов: node curriculum/cho/build.ts [номера через запятую] [секунд на задачу]
//
// Без номеров считает все, это минут пятнадцать на сотню. С номерами обновляет только их.
// Настройки перебора каждой задачи лежат в problems.json под tune: где искать, как глубоко, что считать группой.
import { spawn } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { availableParallelism } from 'node:os'
import { fileURLToPath } from 'node:url'
import { pack, type Packed, solve, type Source } from './solve.ts'

const here = (name: string) => new URL(name, import.meta.url)
const OUT = here('../../packages/content/src/data/cho-answers.json')
const PROBLEMS = here('../../packages/content/src/data/cho-problems.json')
const sources = JSON.parse(readFileSync(here('problems.json'), 'utf8')) as Source[]
const solvable = sources.filter(({ skip }) => !skip)

const run = (n: number, seconds: number): Promise<Packed> =>
  new Promise((done, fail) => {
    const child = spawn(process.execPath, ['--max-old-space-size=6000', fileURLToPath(import.meta.url), '--one', `${n}`], {
      stdio: ['ignore', 'pipe', 'inherit'],
    })
    const timer = setTimeout(() => child.kill(), seconds * 1000)
    let text = ''
    child.stdout.on('data', (part: Buffer) => (text += part.toString()))
    child.on('close', (code) => {
      clearTimeout(timer)
      if (code === 0) done(JSON.parse(text) as Packed)
      else fail(new Error(`Задача ${n} не сошлась`))
    })
  })

const write = (file: URL, list: readonly unknown[]) =>
  writeFileSync(file, `[\n${list.map((one) => JSON.stringify(one)).join(',\n')}\n]\n`)

function readBuilt(): Map<number, Packed> {
  if (!existsSync(OUT)) return new Map()
  return new Map((JSON.parse(readFileSync(OUT, 'utf8')) as Packed[]).map((own) => [own.n, own]))
}

/** Пишем после каждой задачи: прервали, а готовое осталось. Рядом могла закончить другая сборка. */
function save(ready: Packed): void {
  const built = readBuilt().set(ready.n, ready)
  for (const { n, skip } of sources) if (skip) built.delete(n)
  write(OUT, [...built.values()].sort((a, b) => a.n - b.n))
  write(
    PROBLEMS,
    solvable.flatMap(({ tune, ...problem }) => {
      const own = built.get(problem.n)
      // Бой идёт не за все камни цвета: на доске эти камни отметят.
      const target = tune?.stones && { target: tune.stones }
      return own ? [{ ...problem, worth: own.worth, hint: own.hint, ...target }] : []
    }),
  )
}

async function buildAll(numbers: readonly number[], seconds: number): Promise<void> {
  const queue = [...numbers]
  const failed: number[] = []
  const work = async () => {
    for (let n = queue.shift(); n !== undefined; n = queue.shift()) {
      const started = Date.now()
      try {
        save(await run(n, seconds))
        console.log(`${n}: ${Math.round((Date.now() - started) / 100) / 10} с`)
      } catch (error) {
        failed.push(n)
        console.error(String(error))
      }
    }
  }
  await Promise.all(Array.from({ length: Math.max(1, availableParallelism() - 8) }, work))
  if (failed.length) throw new Error(`Не сошлись: ${failed.join(', ')}`)
}

const [flag, value] = process.argv.slice(2)
if (flag === '--one') {
  process.stdout.write(JSON.stringify(pack(solve(sources.find(({ n }) => n === Number(value))!))))
} else {
  await buildAll(flag ? flag.split(',').map(Number) : solvable.map(({ n }) => n), Number(value ?? 3600))
}
