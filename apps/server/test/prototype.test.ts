// Сверка с сервером прототипа: те же ответы, и его папка данных открывается новым сервером.
import { existsSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { afterAll, expect, test } from 'vitest'
import { MIGRATIONS } from '../src/store/schema.ts'
import { type Answer, newPassword, Person } from './person.ts'
import { TestServer } from './server.ts'
import { playLine, seatTwo } from './table.ts'

const [prototype, rewritten] = [new TestServer(), new TestServer()]
const servers = [prototype, rewritten]
afterAll(async () => {
  for (const server of servers) {
    await server.stop()
    server.clean()
  }
})

const password = newPassword()
const LOGIN = 'Алёна'
const rec = { komi: 6.5, me: 'W', setup: { b: ['ee'], w: [] }, log: ['Wcc', { c: 'B', p: 'gg' }, 'W'] }

/** Одна и та же история на любом сервере: все виды запросов и их ответы. */
async function live(server: TestServer): Promise<Record<string, Answer>> {
  const pair = await seatTwo(server, { clock: '20+10', handicap: 2 })
  const { anna, boris, id, white } = pair
  const said: Record<string, Answer> = {}
  said['info'] = await anna.get('/api/info')
  said['guest'] = await anna.get('/api/me')
  // С форой первыми ходят белые.
  said['score'] = await playLine({ black: white, white: pair.black }, 'dd ff df fd - -')
  said['say'] = await white('say', { t: ' Хорошая \u202eпартия ' })
  said['dead'] = await pair.black('dead', { p: 'ff' })
  said['list'] = await boris.get('/api/games')
  await white('agree')
  said['end'] = await pair.black('agree')
  said['again'] = await white('again')
  said['guestHistory'] = await anna.get('/api/history')
  const form = { login: LOGIN, password, name: 'Алёна', face: 'hero-c', lang: 'zh' }
  const games = [{ id: 'bot-game-1', kind: 'bot', foe: 'goro', won: null, n: 9, at: 1.76e12, rec }]
  said['register'] = await anna.post('/api/auth/register', { ...form, state: { v: 1, games } })
  said['me'] = await anna.get('/api/me')
  said['rename'] = await anna.ask('PATCH', '/api/me', { name: 'Алёна Б.', face: 'нет такого' })
  said['state'] = await anna.ask('PUT', '/api/state', { state: { v: 2 }, rev: 1 })
  said['conflict'] = await anna.ask('PUT', '/api/state', { state: { v: 3 }, rev: 1 })
  said['note'] = await anna.post('/api/feedback', { text: 'Замечание', page: '#path' })
  said['notes'] = await anna.get('/api/feedback')
  said['history'] = await anna.get('/api/history')
  said['foeHistory'] = await boris.get('/api/history')
  said['record'] = await boris.get('/api/games/bot-game-1')
  said['game'] = await boris.get(`/api/games/${id}`)
  said['export'] = await anna.get('/api/export')
  said['badNote'] = await anna.post('/api/history', { kind: 'friend', n: 9 })
  said['noRoute'] = await anna.get('/api/nothing')
  return said
}

const TIMES = new Set(['at', 'since', 'started', 'ended', 'now', 'v', 'B', 'W', 'port', 'id', 'next', 'prev'])
/** Время, номера партий и подсказка мёртвых (она случайна) у каждого сервера свои: сверяем их вид. */
const comparable = (answers: Record<string, Answer>): unknown =>
  JSON.parse(JSON.stringify(answers), (key, value: unknown) => {
    if (key === 'since' || key === 'port') return typeof value
    if (TIMES.has(key) && (typeof value === 'number' || typeof value === 'string')) return typeof value
    return value
  })

test('ответы такие же, как у прототипа', async () => {
  await Promise.all([prototype.start('old'), rewritten.start('new')])
  const [was, now] = await Promise.all([live(prototype), live(rewritten)])
  expect(comparable(now)).toEqual(comparable(was))
  expect(was['register']!.status).toBe(200)
})

test('папка данных прототипа открывается без переделки, рядом остаётся копия базы', async () => {
  await prototype.stop()
  await prototype.start('new')
  const anna = new Person(prototype)
  const entered = await anna.post('/api/auth/login', { login: 'алена', password })
  expect(entered).toMatchObject({ status: 200, state: { v: 2 }, me: { login: LOGIN, name: 'Алёна Б.' } })
  expect((await anna.get('/api/history'))['kinds']).toEqual({ bot: 1, guest: 1 })
  expect((await anna.get('/api/feedback'))['items']).toHaveLength(1)
  expect((await anna.get('/api/games'))['items']).toHaveLength(1)

  const version = (file: string) => {
    const db = new DatabaseSync(join(prototype.data, file), { readOnly: true })
    const row = db.prepare('PRAGMA user_version').get()!['user_version']
    const users = db.prepare('SELECT count(*) AS k FROM users').get()!['k']
    db.close()
    return { version: row, users }
  }
  expect(version('tropa.db')).toEqual({ version: MIGRATIONS.length, users: 1 })
  expect(version('tropa-before-v1.db')).toEqual({ version: 0, users: 1 })
})

test('второй запуск копию не повторяет, новой базе копия не нужна', async () => {
  await prototype.stop()
  await prototype.start('new')
  expect(readdirSync(prototype.data).filter((name) => name.includes('before'))).toHaveLength(1)
  expect(existsSync(join(rewritten.data, 'tropa-before-v1.db'))).toBe(false)
})
