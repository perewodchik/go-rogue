// Собирает позиции курса: node curriculum/endgame/build.ts
//
// В chosen.json имя позиции и откуда она: партия/ход, вид задания, чей ход. Итог в приложении, endgame/positions.json.
// Берёт только то, что прошло обе проверки check.ts.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { keyOf } from './check.ts'
import type { Found } from './find.ts'
import chosen from './chosen.json' with { type: 'json' }

const OUT = 'apps/web/src/features/course/endgame/positions.json'
const read = (mask: RegExp) =>
  readdirSync('.work')
    .filter((file) => mask.test(file))
    .flatMap((file) => readFileSync(`.work/${file}`, 'utf8').trim().split('\n'))
    .filter(Boolean)
const wordsOf = (lines: string[]) => new Map(lines.map((line) => line.split(' ') as [string, string]))
const kata = wordsOf(read(/^end-kata\.txt$/))
const wide = wordsOf(read(/^end-wide-/))
interface Line { ask: string; turn: string; found: Found; one: object }
const all = new Map(
  read(/^end-candidates-/).map((line) => {
    const { ask, turn, found, one } = JSON.parse(line) as Line
    return [`${keyOf(found)} ${ask} ${turn}`, one]
  }),
)
const positions = Object.entries(chosen as Record<string, string>).map(([id, source]) => {
  const key = source.split(' ')[0]!
  const one = all.get(source)
  if (!one) throw new Error(`${id}: нет ${source}`)
  if (kata.get(key) !== 'good' || wide.get(key) === 'false') throw new Error(`${id}: ${key} не прошёл проверку`)
  return [id, one]
})
writeFileSync(OUT, `${JSON.stringify(Object.fromEntries(positions))}\n`)
console.log('позиций', positions.length)
