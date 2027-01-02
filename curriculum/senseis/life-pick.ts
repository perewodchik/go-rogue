// Собирает сборник из проверенных задач: node curriculum/senseis/life-pick.ts
// Что проверено, лежит в .work/life-check.jsonl, его пишет life.ts.
//
// Всего двести, от лёгких к трудным. Выбранное записано в life-picked.json: место в нём это ключ прогресса,
// поэтому новые задачи только в конец. Номер на экране это место по сложности, он может меняться.
import { readFileSync, writeFileSync } from 'node:fs'
import { coordsOf, pointAt } from '../../packages/go/src/index.ts'
import { brokenReply } from '../cho/search.ts'
import type { Packed } from '../cho/solve.ts'
import type { Found, Outcome } from './life-try.ts'

const SIZE = 200
/** С этой ступени идёт классика: она труднее всех упражнений. */
const CLASSIC = 5
const here = (name: string) => new URL(name, import.meta.url)
const read = <T>(name: string) => JSON.parse(readFileSync(here(name), 'utf8')) as T
const DATA = '../../packages/content/src/data/'
const PICKED = 'life-picked.json'
/** На поле ещё шире (reach 5, weak 3) верные ходы у них другие. */
const SHAKY = ['beginnerexercise222', 'capturingraceexercise33', 'gokyoshumyosection3problem76']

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

const picked = read<string[]>(PICKED)
/** Что легче, то раньше. Классику ставим после упражнений: её длину перебор видит, а тонкость нет. */
const levelOf = (one: Found) => effort(one) + one.stage * 2
const easier = (a: Found, b: Found) =>
  Number(a.stage >= CLASSIC) - Number(b.stage >= CLASSIC) || levelOf(a) - levelOf(b) || a.id.localeCompare(b.id, 'en', { numeric: true })
/** Перебор спас один-два камня большой группы: правда, но на странице спрашивают про всю. В обратном захвате это и есть задача. */
const isCrumb = ({ goal, black, white, tune, stage }: Found) => {
  const many = (points: string) => points.split(' ').length
  return stage > 1 && many(tune.stones!) < 3 && many(tune.stones!) < many(goal === 'kill' ? white : black)
}
const added = fresh
  .filter((one) => !picked.includes(one.id) && !SHAKY.includes(one.id) && !isCrumb(one) && !brokenReply({ ...one, n: 0 }, one.answer))
  .sort(easier)
  .slice(0, SIZE - picked.length)
  .map(({ id }) => id)
const ids = [...picked, ...added]
const all = new Map(read<{ id: string; source: string }[]>('problems.json').map(({ id, source }) => [id, source]))
const chosen = ids
  .map((id, i) => ({ key: i + 1, ...found.get(id)! }))
  .sort(easier)
  .map((one, i) => ({ n: i + 1, ...one }))

const write = (name: string, list: readonly unknown[]) =>
  writeFileSync(here(name), `[\n${list.map((one) => JSON.stringify(one)).join(',\n')}\n]\n`)
write(PICKED, ids)
// Где край боя: нужно audit.ts, чтобы проверять на том же поле.
write('life-tunes.json', chosen.map(({ n, tune: { stones: _, ...area } }) => ({ n, tune: area })))
write(`${DATA}senseis-answers.json`, chosen.map(({ n, answer }) => ({ ...answer, n })))
write(
  `${DATA}senseis-problems.json`,
  chosen.map(({ n, key, id, goal, black, white, tune, answer: { worth, hint } }) => ({
    ...{ n, key, goal, black, white, worth, hint },
    // О каких камнях речь, если не обо всех.
    ...(tune.stones !== (goal === 'kill' ? white : black) && { target: tune.stones }),
    source: all.get(id),
  })),
)
console.log(`Годится ${fresh.length}, добавлено ${added.length}, всего ${chosen.length}`)
