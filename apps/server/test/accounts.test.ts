import { DatabaseSync } from 'node:sqlite'
import { join } from 'node:path'
import { expect, test } from 'vitest'
import { newLogin, newPassword, Person } from './person.ts'
import { useServer } from './server.ts'

const server = useServer()
const person = () => new Person(server)

test('регистрация: плохие логины и пароли', async () => {
  const password = newPassword()
  const login = newLogin('olga')
  for (const [form, error] of [
    [{ login: 'ab', password }, 'login_form'],
    [{ login: 'Аnna', password }, 'login_form'], // русская А
    [{ login: 'a b c', password }, 'login_form'],
    [{ login, password: '1234567' }, 'password_short'],
    [{ login, password: '12345678' }, 'password_weak'],
    [{ login, password: 'x'.repeat(300) }, 'password_long'],
  ] as const)
    expect((await person().post('/api/auth/register', form)).error).toBe(error)
})

test('регистрация и вход с другого устройства', async () => {
  const [olga, phone] = [person(), person()]
  const login = newLogin('Olga')
  const password = newPassword()
  expect((await olga.get('/api/me'))['me']).toBe(null)
  const joined = await olga.post('/api/auth/register', {
    login,
    password,
    name: '  Ольга\u202e  П. ',
    face: 'hero-b',
    state: { done: { 0.01: 1 } },
  })
  expect(joined).toMatchObject({ status: 200, rev: 1, me: { name: 'Ольга П.' } })
  const [cookie] = olga.setCookies
  expect(cookie).toMatch(/HttpOnly/)
  expect(cookie).toMatch(/SameSite=Lax/)
  expect(cookie).not.toMatch(/Secure/)
  const again = await person().post('/api/auth/register', { login: login.toUpperCase(), password })
  expect(again.error).toBe('login_taken')

  const entered = await phone.post('/api/auth/login', { login: login.toLowerCase(), password })
  expect(entered).toMatchObject({ status: 200, state: { done: { 0.01: 1 } } })
  expect(Object.keys(entered['me']).sort()).toEqual(['face', 'lang', 'login', 'name', 'since'])

  const db = new DatabaseSync(join(server.data, 'tropa.db'), { readOnly: true })
  expect(db.prepare('SELECT pass FROM users WHERE login = ?').get(login)!['pass']).toMatch(/^scrypt\$/)
  const plain = db.prepare('SELECT count(*) k FROM sessions WHERE hash = ?').get(phone.cookies['tropa_s']!)
  db.close()
  expect(plain, 'ключ сессии не лежит в базе').toEqual({ k: 0 })
})

test('смена пароля, выход отовсюду, удаление', async () => {
  const [olga, phone] = [person(), person()]
  const login = newLogin('olga')
  const [password, next] = [newPassword(), newPassword()]
  await olga.post('/api/auth/register', { login, password })
  await phone.post('/api/auth/login', { login, password })
  const wrong = await phone.post('/api/auth/password', { old: 'неверный-пароль', new: next })
  expect(wrong.error).toBe('password_bad')
  expect((await phone.post('/api/auth/password', { old: password, new: next })).status).toBe(200)
  expect((await olga.get('/api/me'))['me'], 'другие устройства вышли').toBe(null)
  expect((await phone.get('/api/me'))['me']).toBeTruthy()
  expect((await olga.post('/api/auth/login', { login, password })).error).toBe('login_bad')
  expect((await olga.post('/api/auth/login', { login, password: next })).status).toBe(200)

  await olga.post('/api/auth/logout', { all: true })
  expect((await phone.get('/api/me'))['me']).toBe(null)
  await olga.post('/api/auth/login', { login, password: next })
  expect((await olga.post('/api/auth/delete', { password })).error).toBe('password_bad')
  expect((await olga.post('/api/auth/delete', { password: next })).status).toBe(200)
  expect((await phone.post('/api/auth/login', { login, password: next })).error).toBe('login_bad')
})

test('подбор пароля: пауза после пяти ошибок, незнакомый логин не отличить', async () => {
  const login = newLogin('petr')
  const password = newPassword()
  await person().post('/api/auth/register', { login, password })
  const thief = person()
  const guess = () => thief.post('/api/auth/login', { login, password: newPassword() })
  const guesses = await Promise.all(Array.from({ length: 9 }, guess))
  const refused = guesses.filter(({ error }) => error === 'login_bad')
  expect(refused.length, 'пачка запросов паузу не обходит').toBe(5)
  expect(guesses.filter(({ status, wait }) => status === 429 && wait > 0).length).toBe(4)
  expect((await thief.post('/api/auth/login', { login, password })).error).toBe('slow')
  const unknown = await person().post('/api/auth/login', { login: newLogin('nobody'), password })
  expect(unknown).toMatchObject({ status: 401, error: 'login_bad' })
})

test('прогресс: номер версии и расхождение', async () => {
  const ivan = person()
  const save = (state: unknown, rev: number) => ivan.ask('PUT', '/api/state', { state, rev })
  const form = { login: newLogin('ivan'), password: newPassword(), state: { done: {} } }
  const { rev } = await ivan.post('/api/auth/register', form)
  expect((await save({ done: { a: 1 } }, rev))['rev']).toBe(2)
  const late = await save({ done: { b: 1 } }, 1)
  expect(late).toMatchObject({ status: 409, error: 'conflict', rev: 2, state: { done: { a: 1 } } })
  expect((await save([], 2)).error).toBe('json')
  expect((await person().ask('PUT', '/api/state', { state: {}, rev: 0 })).error).toBe('auth')
})
