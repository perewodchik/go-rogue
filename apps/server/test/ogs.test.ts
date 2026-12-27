// Вход в OGS через наш сервер. OGS понарошку: настоящий сайт проверки не трогают.
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterAll, beforeAll, beforeEach, expect, test } from 'vitest'
import {
  FakeOgsSite,
  OGS_LOGIN as LOGIN,
  OGS_SESSION as SESSION,
  OGS_USER as USER,
} from '../../../tests/support/fake-ogs-site.ts'
import { Person } from './person.ts'
import { TestServer } from './server.ts'

const server = new TestServer()
let ogs: FakeOgsSite
let person: Person
beforeAll(async () => {
  ogs = await FakeOgsSite.open()
  await server.start({ TROPA_OGS: ogs.address })
})
afterAll(async () => {
  await server.stop()
  ogs.close()
  server.clean()
})
beforeEach(() => {
  ogs.heard.length = 0
  ogs.special = null
  person = new Person(server)
})

test('вход, запросы от своего имени и выход', async () => {
  expect(await person.post('/api/ogs/ask', { method: 'GET', path: 'ui/overview' })).toMatchObject({
    status: 401,
    error: 'auth',
  })
  expect(await person.post('/api/ogs/login', LOGIN)).toMatchObject({ user: USER })
  // Лишнего странице не отдаём.
  const config = await person.post('/api/ogs/ask', { method: 'GET', path: 'ui/config' })
  expect(config).toMatchObject({ answer: { user: USER, user_jwt: 'jwt-1' } })
  expect(JSON.stringify(config)).not.toContain('paypal')

  const body = { game: { width: 9 } }
  await person.post('/api/ogs/ask', { method: 'POST', path: 'players/88/challenge/', body })
  expect(ogs.heard.at(-1)).toMatchObject({
    what: 'POST /api/v1/players/88/challenge/',
    body: JSON.stringify(body),
  })
  expect(ogs.heard.at(-1)!.headers).toMatchObject({ 'x-csrftoken': 'csrf-second-0002' })
  expect(ogs.heard.at(-1)!.headers.referer).toMatch(/^http:\/\/127\.0\.0\.1:\d+\/$/)

  for (const path of ['challenges/', 'challenges/61/accept/']) {
    await person.post('/api/ogs/ask', { method: 'POST', path, body: {} })
    expect(ogs.heard.at(-1)!.what).toBe(`POST /api/v1/${path}`)
  }

  await person.post('/api/ogs/logout')
  expect(ogs.heard.at(-1)!.what).toBe('GET /api/v0/logout')
  expect((await person.post('/api/ogs/ask', { method: 'GET', path: 'ui/config' })).error).toBe('auth')
})

test('через нас можно спросить только то, что нужно вкладке', async () => {
  await person.post('/api/ogs/login', LOGIN)
  ogs.heard.length = 0
  const wrong = [
    ['GET', 'me/'],
    ['POST', 'me/settings'],
    ['DELETE', 'me/friends'],
    ['GET', '../v0/logout'],
    ['GET', 'games/1/../../v0/logout'],
    ['PUT', 'ui/config'],
    ['POST', 'challenges/61/'],
    ['DELETE', 'challenges/61/accept/'],
    ['POST', 'players/8/challenge/?x=1'],
  ]
  for (const [method, path] of wrong)
    expect((await person.post('/api/ogs/ask', { method, path })).error, path).toBe('type')
  expect(ogs.heard).toEqual([])
})

test('отказы OGS становятся понятными словами', async () => {
  expect((await person.post('/api/ogs/login', { ...LOGIN, password: 'nope' })).error).toBe('login_bad')
  expect((await person.post('/api/ogs/login', { name: 'anya' })).error).toBe('json')
  const cases: [number, string, string][] = [
    [200, '{"redirect":"/login/google-oauth2/"}', 'ogs_other'],
    [403, '{"error_code":"banned"}', 'ogs_refused'],
    [403, '<html>Just a moment</html>', 'ogs_refused'],
    [302, '', 'ogs_refused'],
    [502, '', 'ogs_silent'],
    [429, '{}', 'slow'],
  ]
  for (const [status, body, error] of cases) {
    ogs.special = { status, body }
    expect((await person.post('/api/ogs/login', { ...LOGIN, name: `name-${status}` })).error).toBe(error)
  }
})

test('пароля нет ни в ответах, ни в базе, а подбирать его нельзя', async () => {
  const said = JSON.stringify(await person.post('/api/ogs/login', LOGIN))
  expect(said).not.toContain(LOGIN.password)
  const files = readdirSync(server.data).filter((name) => name.startsWith('tropa.db'))
  expect(files.length).toBeGreaterThan(0)
  for (const name of files) {
    const text = readFileSync(join(server.data, name), 'latin1')
    for (const word of [LOGIN.password, SESSION]) expect(text).not.toContain(word)
  }
  let last
  for (let i = 0; i < 12; i++) last = await person.post('/api/ogs/login', { ...LOGIN, password: `try-${i}` })
  expect(last!.error).toBe('slow')
})
