// Собирает позиции курса «Живые и мёртвые формы»: node curriculum/shapes/build.ts [имя через запятую]
//
// Каждой позиции считает ответ, первые верные ходы, показательные линии и, где просят, дерево ответов.
// Посчитанное лежит в answers.json, в приложение уходит без служебного. Без имён считает только новое и изменённое.
import { spawn } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { availableParallelism } from 'node:os'
import { fileURLToPath } from 'node:url'
import type { Point } from '../../packages/go/src/index.ts'
import { growTree, type Turn } from '../cho/tree.ts'
import { judgeOf, placed, verdictOf } from './judge.ts'
import { lineOf } from './line.ts'
import { POSITIONS, type Source } from './positions.ts'

const OUT = new URL('../../apps/web/src/features/course/shapes/positions.json', import.meta.url)
const KNOWN = new URL('answers.json', import.meta.url)
type Built = ReturnType<typeof solve>

function solve(source: Source) {
  const { id, at, prove } = source
  const { own, foe } = placed(source)
  if (source.isOpen)
    return { ...{ id, at, status: source.status, own: own.join(' '), foe: foe.join(' ') }, kills: [], saves: [], foeLine: source.show!, ownLine: '' }
  const { status, kill, live } = verdictOf(source)
  if (status !== source.status) throw new Error(`${id}: ждали ${source.status}, вышло ${status} (${kill}, ${live})`)
  const [killing, living] = [judgeOf(source, 'kill'), judgeOf(source, 'live')]
  const firsts = (judge: typeof killing, worth: number) =>
    worth && judge.options(judge.start, judge.me).filter((point) => point && judge.worth(judge.move(judge.start, point, judge.me)!, judge.rival, 4) >= worth)
  return {
    ...{ id, at, status, own: own.join(' '), foe: foe.join(' ') },
    kills: status === 'dead' ? [] : firsts(killing, kill) || [],
    saves: status === 'alive' ? [] : firsts(living, live) || [],
    // Мёртвую спасают впустую, живую впустую убивают: первым ходит тот, у кого не выйдет.
    foeLine: source.show ? checked(living, source.show) : (status === 'alive' ? lineOf(living, false) : lineOf(killing, true, source.begin)).slice(0, source.stop).join(' '),
    ownLine: (status === 'dead' ? lineOf(killing, false) : status === 'alive' ? [] : lineOf(living, true)).join(' '),
    ...(prove && { goal: prove, turns: pack(growTree(judgeOf(source, prove), { right: 5, wrong: 3, hope: 15 })) }),
  }
}

/** Показ из статьи: после каждого ответа группа должна быть жива. */
function checked(living: ReturnType<typeof judgeOf>, line: string): string {
  let stand = living.start
  for (const [i, point] of (line.split(' ') as Point[]).entries()) {
    stand = living.move(stand, point, i % 2 ? living.me : living.rival)!
    if (i % 2 && living.worth(stand, living.rival, 4) < 4) throw new Error(`${line}: после ${point} группа не жива`)
  }
  return line
}

/** Одинаковые ответы на разные ходы пишем один раз, как в сборнике «Жизнь и смерть». */
const pack = (turns: Turn[]) =>
  turns.map(({ moves }) => {
    const same = new Map<string, string[]>()
    for (const [move, answer] of Object.entries(moves)) {
      const text = JSON.stringify(answer)
      same.set(text, [...(same.get(text) ?? []), move])
    }
    return Object.fromEntries([...same].map(([text, points]) => [points.join(' '), JSON.parse(text) as unknown]))
  })

const keyOf = ({ status: _, ...source }: Source) => JSON.stringify(source)
const known = (): Record<string, Built> => (existsSync(KNOWN) ? (JSON.parse(readFileSync(KNOWN, 'utf8')) as Record<string, Built>) : {})
const lines = (list: [string, unknown][]) => `{\n${list.map(([key, value]) => `${JSON.stringify(key)}: ${JSON.stringify(value)}`).join(',\n')}\n}\n`

const run = (source: Source): Promise<Built> =>
  new Promise((done, fail) => {
    const child = spawn(process.execPath, ['--max-old-space-size=1000', fileURLToPath(import.meta.url), '--one', source.id], { stdio: ['ignore', 'pipe', 'inherit'] })
    let text = ''
    child.stdout.on('data', (part: Buffer) => (text += part.toString()))
    child.on('close', (code) => (code === 0 ? done(JSON.parse(text) as Built) : fail(new Error(source.id))))
  })

async function buildAll(names: string[]): Promise<void> {
  const ready = known()
  const queue = POSITIONS.filter((own) => names.includes(own.id) || !ready[keyOf(own)])
  const failed: string[] = []
  const work = async () => {
    for (let own = queue.shift(); own; own = queue.shift()) {
      const started = Date.now()
      try {
        ready[keyOf(own)] = await run(own)
        writeFileSync(KNOWN, lines(Object.entries(ready)))
        console.log(`${own.id}: ${Math.round((Date.now() - started) / 1000)} с`)
      } catch (error) {
        failed.push(String(error))
      }
    }
  }
  await Promise.all(Array.from({ length: Math.max(1, availableParallelism() - 13) }, work))
  const built = POSITIONS.flatMap((own) => ready[keyOf(own)] ?? [])
  writeFileSync(OUT, lines(built.map(({ id, ...own }) => [id, own])))
  if (failed.length) throw new Error(`Не сошлись: ${failed.join(', ')}`)
  const used = Object.fromEntries(POSITIONS.map((own) => [keyOf(own), ready[keyOf(own)]]))
  writeFileSync(KNOWN, lines(Object.entries(used)))
}

const [flag, value] = process.argv.slice(2)
if (flag === '--one') process.stdout.write(JSON.stringify(solve(POSITIONS.find(({ id }) => id === value)!)))
else await buildAll(flag?.split(',') ?? [])
