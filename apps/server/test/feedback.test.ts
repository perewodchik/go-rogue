import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import type { FeedbackItem } from '@tropa/protocol'
import { expect, test } from 'vitest'
import { newLogin, newPassword, Person } from './person.ts'
import { useServer } from './server.ts'

const server = useServer()
const PIXEL =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='

const ADMIN = resolve(import.meta.dirname, '../src/admin.ts')
const admin = (...args: string[]) =>
  execFileSync(
    process.execPath,
    ['--disable-warning=ExperimentalWarning', ADMIN, ...args, '--data', server.data],
    { encoding: 'utf8' },
  )

test('пустое замечание и плохой снимок не принимаем', async () => {
  const person = new Person(server)
  const send = async (note: object) => (await person.post('/api/feedback', note)).error
  expect(await send({ text: ' ' })).toBe('empty')
  for (const shot of [
    'data:image/svg+xml;base64,PHN2Zz4=',
    'data:image/png;base64,PHN2Zz48L3N2Zz48L3N2Zz48L3N2Zz4=',
    'https://evil.example/a.png',
  ])
    expect(await send({ text: 'Плохой снимок', shot })).toBe('shot_bad')
  const huge = `data:image/png;base64,${'A'.repeat(11.5e6)}`
  expect(await send({ text: 'Большой', shot: huge })).toBe('shot_big')
})

test('замечание со снимком, ответ хозяина, переход в аккаунт', async () => {
  const sveta = new Person(server)
  const first = await sveta.post('/api/feedback', {
    text: 'Кнопка | уехала\n<b>вниз</b>',
    shot: `data:image/png;base64,${PIXEL}`,
    page: '#play',
    ctx: { size: [1920, 1080], lang: 'ru' },
  })
  expect(first['no']).toBe(1)
  expect((await sveta.post('/api/feedback', { text: 'Без снимка' }))['no']).toBe(2)
  const folder = join(server.data, 'feedback')
  const files = readdirSync(folder)
  expect(files).toContainEqual(expect.stringMatching(/^1-\d{4}-\d\d-\d\d\.json$/))
  expect(files).toContainEqual(expect.stringMatching(/^1-.*\.png$/))
  const index = () => readFileSync(join(folder, 'INDEX.md'), 'utf8')
  expect(index()).toMatch(/Кнопка \\\| уехала \\<b\\>вниз/)

  expect(admin('feedback', 'list')).toMatch(/2\. .*\n\s+Без снимка/)
  admin('feedback', 'done', '1', 'Вернули', 'на место')
  const mine: FeedbackItem[] = (await sveta.get('/api/feedback'))['items']
  expect(mine.map(({ no, done, reply, shot }) => [no, done, reply, shot])).toEqual([
    [2, false, '', false],
    [1, true, 'Вернули на место', true],
  ])
  expect((await new Person(server).get('/api/feedback'))['items']).toEqual([])
  expect(index()).toMatch(/Открытых: 1, сделано: 1/)

  await sveta.post('/api/auth/register', { login: newLogin('sveta'), password: newPassword() })
  const moved = (await sveta.get('/api/feedback'))['items']
  expect(moved, 'замечания гостя перешли в аккаунт').toHaveLength(2)
})

test('admin: новый пароль, список людей, копия', async () => {
  const sveta = new Person(server)
  const login = newLogin('sveta')
  await sveta.post('/api/auth/register', { login, password: newPassword() })
  const password = /: (\S+)\s*$/m.exec(admin('password', login))![1]
  expect((await sveta.get('/api/me'))['me']).toBe(null)
  expect((await sveta.post('/api/auth/login', { login, password })).status).toBe(200)
  expect(admin('users')).toContain(login)
  admin('backup')
  const [copy] = readdirSync(join(server.data, 'backup'))
  expect(existsSync(join(server.data, 'backup', copy!, 'tropa.db'))).toBe(true)
})
