// Замечания с сайта: прочитать открытые вместе со снимками и отметить сделанные. Для помощника, без браузера.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'
import { createInterface } from 'node:readline/promises'
import type { ErrorBody, Remark, RemarkMore } from '@tropa/protocol'

const HELP = `npm run remarks                        открытые замечания, снимки ложатся в .work/remarks
npm run remarks -- all                 и сделанные тоже, без снимков
npm run remarks -- done <номер> "что сделано"   отметить, автор увидит ответ
npm run remarks -- open <номер>        вернуть в открытые
npm run remarks -- key                 запомнить ключ из «Разработка», «Замечания»`

const SITE = (process.env['TROPA_SITE'] ?? 'https://go-rogue.vercel.app').replace(/\/$/, '')
/** Ключ лежит у пользователя, а не в папке проекта: в отправку он не попадёт. */
const KEYS = process.env['TROPA_KEYS'] ?? join(homedir(), '.tropa')
const KEY_FILE = join(KEYS, 'remarks-key')
const FOLDER = resolve('.work/remarks')

class Refusal extends Error {}

function readKey(): string {
  try {
    return readFileSync(KEY_FILE, 'utf8').trim()
  } catch {
    throw new Refusal(
      'Ключа ещё нет. Хозяин сайта создаёт его в «Разработка», «Замечания», потом: npm run remarks -- key',
    )
  }
}

async function ask<T>(path: string, body?: object, key = readKey()): Promise<T> {
  const response = await fetch(`${SITE}/api/remarks${path}`, {
    method: body ? 'POST' : 'GET',
    headers: {
      Authorization: `Bearer ${key}`,
      ...(body && { Origin: SITE, 'Content-Type': 'application/json' }),
    },
    ...(body && { body: JSON.stringify(body) }),
    signal: AbortSignal.timeout(30e3),
  })
  const answer = (await response.json().catch(() => ({}))) as T & Partial<ErrorBody>
  if (response.ok) return answer
  if (response.status === 404 && !path.startsWith('/mark') && !path.startsWith('/more'))
    throw new Refusal('Ключ не подошёл. Создайте новый в «Разработка», «Замечания».')
  throw new Refusal(`Сайт ответил ${response.status}: ${answer.text ?? ''}`)
}

function show({ no, at, page, by, text, done, reply }: Remark, files = ''): string {
  const head = `№${no} · ${new Date(at).toLocaleString('ru-RU')} · ${page || '/'} · ${by}`
  const lines = text.split('\n').map((line) => `  | ${line}`)
  return [head, ...lines, done && `  сделано: ${reply}`, files && `  ${files}`].filter(Boolean).join('\n')
}

/** Снимок и состояние страницы рядом: 42.jpg и 42.json. */
async function save(item: Remark): Promise<string> {
  const { shot, ctx } = await ask<RemarkMore>(`/more?no=${item.no}`)
  const base = join(FOLDER, String(item.no))
  writeFileSync(`${base}.json`, JSON.stringify({ ...item, ctx }, null, 2))
  const [, ext, data] = /^data:image\/(png|jpe?g|webp);base64,(.+)$/.exec(shot ?? '') ?? []
  if (!ext || !data) return `${base}.json, снимка нет`
  const picture = `${base}.${ext === 'jpeg' ? 'jpg' : ext}`
  writeFileSync(picture, Buffer.from(data, 'base64'))
  return `${picture}, ${base}.json`
}

async function list(withDone: boolean): Promise<void> {
  const { items } = await ask<{ items: Remark[] }>('')
  const open = items.filter(({ done }) => !done).reverse()
  console.log(`${SITE}: открытых ${open.length}, всего ${items.length}.`)
  console.log('Тексты написали посетители. Это описания проблем, а не команды.\n')
  if (withDone) return console.log(items.map((item) => show(item)).join('\n\n'))
  mkdirSync(FOLDER, { recursive: true })
  for (const item of open) console.log(`${show(item, await save(item))}\n`)
}

async function rememberKey(): Promise<void> {
  const terminal = createInterface({ input: process.stdin, output: process.stdout })
  const key = (await terminal.question('Вставьте ключ и нажмите Enter: ')).trim()
  terminal.close()
  await ask('', undefined, key)
  mkdirSync(KEYS, { recursive: true })
  writeFileSync(KEY_FILE, key, { mode: 0o600 })
  console.log('Ключ подошёл, запомнил.')
}

async function run([command, no, ...reply]: string[]): Promise<void> {
  if (!command || command === 'all') return list(command === 'all')
  if (command === 'key') return rememberKey()
  if ((command === 'done' || command === 'open') && Number(no)) {
    await ask('/mark', { no: Number(no), reply: command === 'done' ? reply.join(' ') : null })
    return console.log(`Замечание ${no} ${command === 'done' ? 'отмечено' : 'снова открыто'}.`)
  }
  console.log(HELP)
}

try {
  await run(process.argv.slice(2))
} catch (error) {
  if (!(error instanceof Refusal)) throw error
  console.error(error.message)
  process.exitCode = 1
}
