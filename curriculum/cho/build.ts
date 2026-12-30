// Собирает деревья ответов: node curriculum/cho/build.ts [номера через запятую] [секунд на задачу]
//
// Без номеров считает все, это минут пятнадцать на сотню. С номерами обновляет только их.
// Настройки перебора каждой задачи лежат в problems.json под tune: где искать, как глубоко, что считать группой.
import { spawn } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { availableParallelism } from 'node:os'
import { fileURLToPath } from 'node:url'
import { crop } from '../../packages/board/src/view/crop.ts'
import { Board, coordsOf, type Point } from '../../packages/go/src/index.ts'
import { battlefield, near } from './area.ts'
import { type Goal, Judge } from './judge.ts'
import { growTree, type Turn } from './tree.ts'

interface Tune {
  /** По умолчанию 3: на самый край области группа ходить не может. */
  reach?: number
  weak?: number
  deep?: number
  threats?: number
  /** 0: чужие дыхания снаружи не добавляем, область и так велика. Нужные пункты тогда в plus. */
  strike?: 0
  /** Камни группы, если это не все камни цвета. */
  stones?: string
  /** Область боя целиком. */
  area?: string
  /** Чего не хватило в найденной области. */
  plus?: string
  bent?: string
  /** Наружные пункты, которые нападающий всегда успеет занять: считаем, что его камни уже там. */
  filled?: string
}
interface Source {
  n: number
  goal: Goal
  black: string
  white: string
  /** Живут, но двух глаз не строят. */
  seki?: true
  /** Перебор не сошёлся: в сборнике на этом номере заглушка. */
  skip?: true
  tune?: Tune
}
/**
 * Подсказка, которую доказал перебор. swap: ключевой ход решающего это и лучший ход соперника.
 * outside: ход снаружи, от своих живых камней. inside: ход внутрь.
 */
type Hint = 'swap' | 'outside' | 'inside'
interface Built {
  n: number
  worth: number
  hint: Hint
  turns: Turn[]
}

const here = (name: string) => new URL(name, import.meta.url)
const OUT = here('../../packages/content/src/data/cho-answers.json')
const PROBLEMS = here('../../packages/content/src/data/cho-problems.json')
const sources = JSON.parse(readFileSync(here('problems.json'), 'utf8')) as Source[]
const solvable = sources.filter(({ skip }) => !skip)
const split = (points: string) => points.split(' ')

function solve({ n, goal, ...source }: Source): Built {
  const { reach = 3, weak = 0, deep = 27, threats = 3, strike, ...tune } = source.tune ?? {}
  const black = split(source.black)
  const white = split(source.white)
  const target = goal === 'kill' ? 'W' : 'B'
  const stones = tune.stones ? split(tune.stones) : target === 'W' ? white : black
  const found = tune.area
    ? split(tune.area)
    : battlefield({ size: 19, black, white }, target, stones, { reach, weak, canStrike: goal === 'live' && strike !== 0 })
  const view = crop({ size: 19, black, white })
  const area = [...new Set([...found, ...(tune.plus ? split(tune.plus) : [])])].filter((point) => {
    const [x, y] = coordsOf(point)
    return x <= view.x1 && y <= view.y1
  })
  const filled = tune.filled ? split(tune.filled) : []
  const task = {
    black: target === 'W' ? [...black, ...filled] : black,
    white: target === 'B' ? [...white, ...filled] : white,
    ...{ target, stones, area },
  } as const
  const judge = new Judge({ goal, task, real: { black, white }, deepest: deep, threats })
  const bent = tune.bent ? split(tune.bent) : []
  const turns = growTree(judge, { right: 5, wrong: 3, hope: 13, bent })
  const hint = hintOf(judge, turns[0]!, Board.from({ size: 19, black, white }))
  return { n, worth: turns[0]!.worth, hint, turns }
}

function hintOf(judge: Judge, { moves }: Turn, board: Board): Hint {
  const good = Object.keys(moves).filter((move) => moves[move]!.good)
  const { start, me, rival } = judge
  const isShared = good.some((point) => {
    const taken = judge.move(start, point, rival)
    return taken && judge.worth(taken, me, 4) === 0
  })
  if (isShared) return 'swap'
  const reaches = (point: Point) => near(board, point).some((side) => board.at(side) === 'B')
  return good.some(reaches) ? 'outside' : 'inside'
}

/** Одинаковые ответы на разные ходы пишем один раз: "aa ba ca": ответ. */
function pack({ n, worth, hint, turns }: Built) {
  return {
    n,
    worth,
    hint,
    turns: turns.map(({ moves }) => {
      const same = new Map<string, string[]>()
      for (const [move, answer] of Object.entries(moves)) {
        const text = JSON.stringify(answer)
        same.set(text, [...(same.get(text) ?? []), move])
      }
      return Object.fromEntries([...same].map(([text, points]) => [points.join(' '), JSON.parse(text) as unknown]))
    }),
  }
}

type Packed = ReturnType<typeof pack>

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
    solvable.flatMap(({ tune: _, ...problem }) => {
      const own = built.get(problem.n)
      return own ? [{ ...problem, worth: own.worth, hint: own.hint }] : []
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
