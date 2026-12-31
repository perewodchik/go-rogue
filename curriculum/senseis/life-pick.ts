// Собирает из проверенных задач две сотни: node curriculum/senseis/life-pick.ts
// Что проверено, лежит в .work/life-check.jsonl, его пишет life.ts.
//
// Первая сотня из простых упражнений, вторая из трудных. Внутри сотни от лёгких к трудным.
// Выбранное записано в life-picked.json: номера задач это ключи прогресса, менять их нельзя.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { coordsOf, pointAt } from '../../packages/go/src/index.ts'
import type { Packed } from '../cho/solve.ts'
import type { Found, Outcome } from './life-try.ts'

const SIZE = 100
const here = (name: string) => new URL(name, import.meta.url)
const read = <T>(name: string) => JSON.parse(readFileSync(here(name), 'utf8')) as T
const DATA = '../../packages/content/src/data/'
const PICKED = 'life-picked.json'

const outcomes = readFileSync('.work/life-check.jsonl', 'utf8').trim().split('\n').map((line) => JSON.parse(line) as Outcome)
const found = new Map(outcomes.flatMap((one) => ('found' in one ? [[one.found.id, one.found] as const] : [])))

/** Сколько своих ходов до решения, если соперник упирается. */
function length({ turns }: Packed, at = 0): number {
  const good = Object.values(turns[at]!).filter((answer) => answer.good)
  return 1 + Math.max(0, ...good.map(({ next }) => (next === undefined ? 0 : length({ turns } as Packed, next))))
}
/** Ошибки, на которые нужен точный ответ: столько ходов похожи на верный. */
const traps = ({ turns }: Packed) =>
  Object.entries(turns[0]!).flatMap(([points, { good, reply }]) => (good || !reply ? [] : points.split(' '))).length
const effort = ({ answer, good }: Found) =>
  length(answer) * 3 + Math.min(traps(answer), 12) / 4 - good.length + (answer.worth < 4 ? 3 : 0)

/** Одинаковые позиции, как их ни поверни. Чьи камни чёрные, для решающего видно и так. */
function keyOf({ black, white }: { black: string; white: string }): string {
  const turn = (points: string, k: number) =>
    points
      .split(' ')
      .map((point) => {
        const [x, y] = coordsOf(point)
        return k ? pointAt(y, x) : point
      })
      .sort()
      .join()
  return [0, 1].map((k) => `${turn(black, k)}/${turn(white, k)}`).sort()[0]!
}
const seen = new Set(read<{ black: string; white: string }[]>(`${DATA}cho-problems.json`).map(keyOf))
const fresh = [...found.values()].filter((one) => {
  const key = keyOf(one)
  if (seen.has(key)) return false
  seen.add(key)
  return true
})

function choose(): string[] {
  const byEffort = (list: Found[]) => list.sort((a, b) => effort(a) - effort(b) || a.id.localeCompare(b.id, 'en', { numeric: true }))
  const simple = byEffort(fresh.filter(({ stage }) => stage === 2))
  const first = simple.slice(0, SIZE)
  const hard = fresh.filter(({ stage }) => stage > 2)
  // Не хватило трудных: добираем самыми трудными из простых.
  const spare = simple.slice(SIZE).reverse()
  const second = byEffort([...hard, ...spare.slice(0, Math.max(0, SIZE - hard.length))]).slice(0, SIZE)
  console.log(`Проверено ${outcomes.length}, годится ${fresh.length}: простых ${simple.length}, трудных ${hard.length}. Добрано из простых ${second.filter(({ stage }) => stage === 2).length}`)
  return [...first, ...second].map(({ id }) => id)
}
const isKept = existsSync(here(PICKED)) && !process.argv.includes('--again')
const ids = isKept ? read<string[]>(PICKED) : choose()
const sources = new Map(read<{ id: string; source: string }[]>('problems.json').map(({ id, source }) => [id, source]))
const chosen = ids.map((id, i) => ({ n: i + 1, ...found.get(id)! }))

const write = (name: string, list: readonly unknown[]) =>
  writeFileSync(here(name), `[\n${list.map((one) => JSON.stringify(one)).join(',\n')}\n]\n`)
if (!isKept) write(PICKED, ids)
write(`${DATA}senseis-answers.json`, chosen.map(({ n, answer }) => ({ ...answer, n })))
write(
  `${DATA}senseis-problems.json`,
  chosen.map(({ n, id, goal, black, white, tune, answer: { worth, hint } }) => ({
    ...{ n, goal, black, white, worth, hint },
    // О каких камнях речь, если не обо всех.
    ...(tune.stones !== (goal === 'kill' ? white : black) && { target: tune.stones }),
    source: sources.get(id),
  })),
)
console.log(`Записано ${chosen.length}`)
