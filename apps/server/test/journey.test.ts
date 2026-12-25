// Путь человека: что сервер записывает, кому показывает и когда забывает.
import { execFile } from 'node:child_process'
import { createHash, randomBytes } from 'node:crypto'
import { existsSync } from 'node:fs'
import { join as path, resolve } from 'node:path'
import { afterAll, beforeAll, expect, test } from 'vitest'
import { NeonRemarks } from '../src/cloud/NeonRemarks.ts'
import { neonRun } from '../src/cloud/neon.ts'
import { Journeys } from '../src/journey/Journeys.ts'
import { localRun } from '../src/journey/local.ts'
import { newLogin, newPassword, Person } from './person.ts'
import { TestServer } from './server.ts'

const key = randomBytes(32).toString('base64url')
const PIXEL =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='
const server = new TestServer()
beforeAll(() => server.start({ TROPA_ADMIN: createHash('sha256').update(key).digest('hex') }))
afterAll(async () => {
  await server.stop()
  server.clean()
})

const id = () => randomBytes(8).toString('hex')
const batch = (visit: string, device: string, ...steps: object[]) => ({
  visit,
  device,
  info: { lang: 'ru', size: '1440×900' },
  steps,
})
const press = (at: number) => ({ at, name: 'press', page: 'trail', data: { label: 'Книга' } })

let owner: Person
async function join(start: string): Promise<Person> {
  const person = new Person(server)
  await person.post('/api/auth/register', { login: newLogin(start), password: newPassword() })
  return person
}

test('хозяином становятся по ключу, и ключ срабатывает один раз', async () => {
  const other = await join('other')
  owner = await join('owner')
  expect((await new Person(server).post('/api/auth/admin', { key })).error).toBe('auth')
  expect((await other.post('/api/auth/admin', { key: 'x' })).error).toBe('admin_key')
  expect((await other.get('/api/journey/visits')).error).toBe('none')
  expect((await owner.post('/api/auth/admin', { key }))['me'].admin).toBe(true)
  expect((await owner.get('/api/me'))['me'].admin).toBe(true)
  expect((await other.post('/api/auth/admin', { key })).error).toBe('admin_key')
  expect((await other.get('/api/me'))['me']).not.toHaveProperty('admin')

  const [visit, device] = [id(), id()]
  const guest = new Person(server)
  await guest.post('/api/journey', batch(visit, device, press(1000), press(1001)))
  // Та же порция второй раз: ответ потерялся, браузер прислал снова.
  await guest.post('/api/journey', batch(visit, device, press(1001), press(1002)))
  const { visits } = await owner.get('/api/journey/visits')
  expect(visits).toMatchObject([{ id: visit, device, login: null, steps: 3, info: { lang: 'ru' } }])
  expect(visits[0].ip).toMatch(/127\.0\.0\.1|::1/)
  const { visits: paths } = await owner.get(`/api/journey/steps?visits=${visit}`)
  expect(paths[0].steps.map(({ at }: { at: number }) => at)).toEqual([1000, 1001, 1002])
  expect((await guest.get(`/api/journey/steps?visits=${visit}`)).error).toBe('none')

  // Вошёл посреди захода: заход получает логин. Удалил аккаунт: пути больше нет.
  const login = newLogin('sveta')
  const password = newPassword()
  await guest.post('/api/auth/register', { login, password })
  await guest.post('/api/journey', batch(visit, device, press(1003)))
  expect((await owner.get('/api/journey/visits'))['visits'][0].login).toBe(login)
  await guest.post('/api/auth/delete', { password })
  expect((await owner.get('/api/journey/visits'))['visits']).toEqual([])
})

test('хозяин стирает выбранные заходы, остальные на месте', async () => {
  const guest = new Person(server)
  const [first, second, third] = [id(), id(), id()]
  for (const visit of [first, second, third]) await guest.post('/api/journey', batch(visit, id(), press(1)))
  expect((await guest.post('/api/journey/remove', { visits: [first] })).error).toBe('none')
  for (const visits of [undefined, [], 'x', [1]])
    expect((await owner.post('/api/journey/remove', { visits })).error).toBe('type')
  expect((await owner.post('/api/journey/remove', { visits: [first, second] })).status).toBe(200)
  const left = (await owner.get('/api/journey/visits'))['visits'] as { id: string }[]
  expect(left.map((visit) => visit.id)).toEqual([third])
  const { visits: paths } = await owner.get(`/api/journey/steps?visits=${first},${third}`)
  expect(paths.map(({ steps }: { steps: object[] }) => steps.length)).toEqual([0, 1])
})

test('уборка стирает проверки из браузера без окна вместе с событиями, а людей оставляет', async () => {
  const db = localRun(path(server.data, 'sweep'))
  const journeys = new Journeys(db.run)
  const sender = { who: null, login: null, ip: '10.0.0.1' }
  const add = async (browser: string) => {
    const visit = id()
    await journeys.add({ visit, device: id(), info: { browser }, steps: [press(1)] }, sender)
    return visit
  }
  const check = await add('Mozilla/5.0 (X11; Linux x86_64) HeadlessChrome/149.0.0.0 Safari/537.36')
  const person = await add('Mozilla/5.0 (Windows NT 10.0) Chrome/149.0.0.0 Safari/537.36')
  await journeys.sweep()
  expect((await journeys.visits()).map((visit) => visit.id)).toEqual([person])
  expect((await journeys.steps([check, person])).map(({ steps }) => steps.length)).toEqual([0, 1])
  db.close()
})

test('чужое и лишнее в событиях не проходит', async () => {
  const send = (body: object) => new Person(server).post('/api/journey', body)
  expect((await send(batch('../x', id(), press(1)))).error).toBe('type')
  expect((await send({ visit: id(), device: id(), steps: 'x' })).error).toBe('type')
  const many = Array.from({ length: 101 }, (_, i) => press(i))
  expect((await send(batch(id(), id(), ...many))).error).toBe('type')
  const odd = { at: 5, name: 'press', page: 'x', data: { deep: { a: 1 }, long: 'я'.repeat(5000), ok: 1 } }
  expect(await send(batch(id(), id(), odd, { at: 'x', name: 'press' }, { at: 6, name: 'DROP' }))).toEqual({
    status: 200,
  })
})

test('для Postgres знаки вопроса становятся номерами', async () => {
  const seen: object[] = []
  const run = neonRun(async (...queries) => {
    seen.push(...queries)
    return []
  })
  await run({ text: 'SELECT ? WHERE a IN (?, ?)', values: [1, 'b', null] })
  expect(seen).toEqual([{ query: 'SELECT $1 WHERE a IN ($2, $3)', params: [1, 'b', null] }])
})

const REMARKS = resolve(import.meta.dirname, '../src/remarks.ts')
/** Скрипт хозяина. Свой каталог с ключом, чтобы не тронуть настоящий. */
function script(args: string[], input = ''): Promise<string> {
  const env = { ...process.env, TROPA_SITE: server.url, TROPA_KEYS: path(server.data, 'keys') }
  return new Promise((done) => {
    const child = execFile(process.execPath, [REMARKS, ...args], { env, cwd: server.data }, (_, out, err) =>
      done(out + err),
    )
    child.stdin!.end(input)
  })
}

test('все замечания видит хозяин и его скрипт с ключом', async () => {
  const guest = new Person(server)
  const shot = `data:image/png;base64,${PIXEL}`
  const sent = { text: 'Кнопка уехала', page: '/play', shot, ctx: { size: [1, 2] } }
  const { no } = await guest.post('/api/feedback', sent)
  for (const more of ['', `/more?no=${no}`])
    expect((await guest.get(`/api/remarks${more}`)).error).toBe('none')
  expect((await guest.post('/api/remarks/mark', { no, reply: 'x' })).error).toBe('none')
  expect((await guest.post('/api/remarks/key')).error).toBe('none')
  expect((await owner.get('/api/remarks'))['items']).toMatchObject([
    { no, text: 'Кнопка уехала', page: '/play', by: 'гость', done: false, shot: true },
  ])
  expect(await owner.get(`/api/remarks/more?no=${no}`)).toMatchObject({ shot, ctx: { size: [1, 2] } })
  expect((await owner.get('/api/remarks/more?no=99')).error).toBe('none')
  expect((await owner.post('/api/remarks/mark', { no: 'x', reply: '' })).error).toBe('type')

  // Слова правит только хозяин, пустыми их не сделать.
  const edited = { no, text: 'Кнопка уехала вниз' }
  expect((await guest.post('/api/remarks/edit', edited)).error).toBe('none')
  expect((await owner.post('/api/remarks/edit', { no, text: ' ' })).error).toBe('empty')
  expect((await owner.post('/api/remarks/edit', { no: 99, text: 'Нет такого' })).error).toBe('none')
  expect((await owner.post('/api/remarks/edit', edited)).error).toBeUndefined()
  expect((await owner.get('/api/remarks'))['items']).toMatchObject([{ no, text: 'Кнопка уехала вниз' }])
  expect(await owner.get(`/api/remarks/more?no=${no}`)).toMatchObject({ shot, ctx: { size: [1, 2] } })

  expect(await script([])).toContain('Ключа ещё нет')
  expect(await script(['key'], 'чужой\n')).not.toContain('запомнил')
  const { key: old } = await owner.post('/api/remarks/key')
  expect(await script(['key'], `${old}\n`)).toContain('Ключ подошёл')
  expect(await script([])).toMatch(/открытых 1[^]*Кнопка уехала[^]*\.png/)
  expect(existsSync(path(server.data, `.work/remarks/${no}.png`))).toBe(true)
  expect(await script(['done', String(no), 'Вернули', 'на место'])).toContain('отмечено')
  expect((await guest.get('/api/feedback'))['items']).toMatchObject([
    { no, done: true, reply: 'Вернули на место' },
  ])
  expect(await script([])).toContain('открытых 0')

  // Ключ открывает только замечания, а новый отключает прежний.
  const bearer = { Authorization: `Bearer ${old}` }
  expect((await guest.ask('GET', '/api/journey/visits', undefined, bearer)).error).toBe('none')
  expect((await guest.post('/api/remarks/key', {}, bearer)).error).toBe('none')
  expect((await guest.post('/api/remarks/edit', edited, bearer)).error).toBe('none')
  await owner.post('/api/remarks/key')
  expect(await script([])).toContain('Ключ не подошёл')
})

test('замечания в облаке: список, снимок, ответ', async () => {
  const note = JSON.stringify({
    text: 'Привет',
    page: '/me',
    ctx: 1,
    by: { key: 'u1', name: 'Аня', login: 'anya' },
  })
  const seen: string[] = []
  const remarks = new NeonRemarks(async (...queries) => {
    seen.push(...queries.map(({ query }) => query))
    return [[{ no: '7', at: '1000.4', note, done: null, shot: 't' }]]
  })
  expect(await remarks.list()).toEqual([
    { no: 7, text: 'Привет', page: '/me', at: 1000, done: false, reply: '', shot: true, by: 'anya' },
  ])
  expect((await remarks.mine(['u1']))[0]).not.toHaveProperty('by')
  expect(await remarks.more(7)).toEqual({ shot: 't', ctx: 1 })
  expect(await remarks.mark(7, 'Готово')).toBe(true)
  expect(seen.at(-1)).toMatch(/^UPDATE tropa_remarks SET done = \$2 WHERE no = \$1/)
  expect(await remarks.edit(7, 'Пока')).toBe(true)
  expect(seen.at(-1)).toContain("jsonb_set(note::jsonb, '{text}', $2::jsonb)")
})
