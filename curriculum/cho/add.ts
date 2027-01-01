// Кладёт в сборник то, что нашёл find.ts: node curriculum/cho/add.ts 201-500
// Каких номеров нет, на месте тех в сборнике заглушки.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import type { Outcome } from './find.ts'
import type { Packed, Source } from './solve.ts'

const here = (name: string) => new URL(name, import.meta.url)
const SOURCES = here('problems.json')
const DATA = '../../packages/content/src/data/'
const read = <T>(file: URL) => JSON.parse(readFileSync(file, 'utf8')) as T
const lines = (list: readonly unknown[], indent = '') =>
  `[\n${list.map((one) => indent + JSON.stringify(one)).join(',\n')}\n]\n`
const byNumber = <T extends { n: number }>(old: readonly T[], added: readonly T[]) =>
  [...new Map([...old, ...added].map((one) => [one.n, one])).values()].sort((a, b) => a.n - b.n)

/** Записанный ответ белых на настоящей доске невозможен: так говорит tests/unit/life.test.ts. */
const BROKEN = new Set([331])

const [from, to] = process.argv[2]!.split('-').map(Number) as [number, number]
const LOG = '.work/cho-found.jsonl'
const outcomes = (existsSync(LOG) ? readFileSync(LOG, 'utf8').trim().split('\n') : []).map((line) => JSON.parse(line) as Outcome)
// Что уже в сборнике, не трогаем: часть ответов потом пересчитана глубже, чем в журнале.
const known = read<Source[]>(SOURCES)
const isNew = (n: number) => n >= from && n <= to && !BROKEN.has(n) && !known.some((own) => own.n === n)
const found = outcomes.flatMap((one) => ('source' in one && isNew(one.n) ? [one] : []))

const sources = byNumber(known, found.map(({ source }) => source))
writeFileSync(SOURCES, lines(sources, '  '))
const answers = byNumber(read<Packed[]>(here(`${DATA}cho-answers.json`)), found.map(({ answer }) => answer))
writeFileSync(here(`${DATA}cho-answers.json`), lines(answers))
const own = new Map(sources.map((source) => [source.n, source]))
const problems = answers.map(({ n, worth, hint }) => {
  const { tune, ...source } = own.get(n)!
  return { ...source, worth, hint, ...(tune?.stones && { target: tune.stones }) }
})
writeFileSync(here(`${DATA}cho-problems.json`), lines(problems))
console.log(`Добавлено ${found.length}, всего ${answers.length}`)
