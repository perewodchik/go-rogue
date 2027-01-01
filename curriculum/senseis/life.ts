// Проверяет задачи Sensei's Library на жизнь и смерть: node curriculum/senseis/life.ts [секунд на задачу] [процессов] [again]
// Итог по каждой копится в .work/life-check.jsonl: прервали, продолжит с того же места. Чтобы начать заново, удалите файл.
// again: второй проход по тем, что не успели. Времени дайте больше; прервали его, и он начнёт с них заново.
import { spawn } from 'node:child_process'
import { appendFileSync, existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { attempt, type Collected, type Outcome } from './life-try.ts'

const TOPICS = ['обратный захват', 'лестница', 'гонка дыханий', 'жизнь']
const LOG = '.work/life-check.jsonl'
const read = <T>(name: string) => JSON.parse(readFileSync(new URL(name, import.meta.url), 'utf8')) as T
const all = read<Collected[]>('problems.json')

function run(id: string, seconds: number): Promise<Outcome> {
  return new Promise((done) => {
    const child = spawn(process.execPath, ['--max-old-space-size=3000', fileURLToPath(import.meta.url), '--one', id], {
      stdio: ['ignore', 'pipe', 'ignore'],
    })
    const timer = setTimeout(() => child.kill(), seconds * 1000)
    let text = ''
    child.stdout.on('data', (part: Buffer) => (text += part.toString()))
    child.on('close', (code) => {
      clearTimeout(timer)
      done(code === 0 ? (JSON.parse(text) as Outcome) : { id, why: 'не успел' })
    })
  })
}

const [first, second, third] = process.argv.slice(2)
if (first === '--one') {
  process.stdout.write(JSON.stringify(attempt(all.find(({ id }) => id === second)!)))
} else {
  const known = existsSync(LOG) ? readFileSync(LOG, 'utf8').trim().split('\n') : []
  const done = new Set(known.flatMap((line) => {
    const one = JSON.parse(line) as Outcome
    if ('found' in one) return [one.found.id]
    return third === 'again' && one.why === 'не успел' ? [] : [one.id]
  }))
  // Эти уже стоят на дороге.
  const used = new Set(Object.values(read<Record<string, { id: string }[]>>('../../packages/content/src/data/built/problems.json')).flat().map(({ id }) => id))
  const queue = all.filter(({ id, topic }) => TOPICS.some((own) => topic.startsWith(own)) && !used.has(id) && !done.has(id)).sort((a, b) => a.stage - b.stage).map(({ id }) => id)
  console.log(`Осталось ${queue.length}`)
  const work = async () => {
    for (let id = queue.shift(); id; id = queue.shift())
      appendFileSync(LOG, `${JSON.stringify(await run(id, Number(first ?? 40)))}\n`)
  }
  await Promise.all(Array.from({ length: Number(second ?? 4) }, work))
}
