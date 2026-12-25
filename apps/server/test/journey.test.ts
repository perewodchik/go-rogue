// Путь человека: что сервер записывает, кому показывает и когда забывает.
import { createHash, randomBytes } from 'node:crypto'
import { afterAll, beforeAll, expect, test } from 'vitest'
import { neonRun } from '../src/cloud/neon.ts'
import { newLogin, newPassword, Person } from './person.ts'
import { TestServer } from './server.ts'

const key = randomBytes(32).toString('base64url')
const server = new TestServer()
beforeAll(() => server.start('new', { TROPA_ADMIN: createHash('sha256').update(key).digest('hex') }))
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
