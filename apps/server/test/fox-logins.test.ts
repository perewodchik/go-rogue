// Запомненный вход в Fox.
import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { expect, test } from 'vitest'
import { FOX_LOGIN } from '../../../tests/support/fake-fox.ts'
import { fox, server, startServer, tab, useFoxTab } from './fox-tab.ts'

useFoxTab()

test('вход запоминается, пока пароль подходит', async () => {
  const saved = (): number => {
    const db = new DatabaseSync(join(server.data, 'tropa.db'), { readOnly: true })
    const { k } = db.prepare('SELECT count(*) AS k FROM fox_logins').get() as { k: number }
    db.close()
    return k
  }
  // Не подошёл или не просили: не запоминаем.
  await tab.login({ ...FOX_LOGIN, password: 'nope', keep: true })
  expect((await tab.until(({ flaw }) => flaw === 'password')).saved).toBeNull()
  await tab.login(FOX_LOGIN)
  expect((await tab.until(({ status }) => status === 'on')).saved).toBeNull()
  expect(saved()).toBe(0)
  expect((await tab.login({ saved: true })).status).toBe(409)

  await tab.login({ ...FOX_LOGIN, keep: true })
  expect((await tab.until(({ status, saved }) => status === 'on' && saved)).saved).toBe(FOX_LOGIN.name)
  // В файлах базы ни имени, ни пароля, ни его MD5.
  const files = ['tropa.db', 'tropa.db-wal']
    .map((file) => join(server.data, file))
    .filter((file) => existsSync(file))
    .map((file) => readFileSync(file, 'latin1'))
  const secret = createHash('md5').update(FOX_LOGIN.password).digest('hex')
  for (const word of [FOX_LOGIN.name, FOX_LOGIN.password, secret]) expect(files.join('')).not.toContain(word)

  // Сервер перезапустили, а браузер тот же.
  tab.close()
  await server.stop()
  await startServer()
  await tab.open()
  expect(tab.now).toMatchObject({ status: 'off', saved: FOX_LOGIN.name })
  await tab.login({ saved: true })
  await tab.until(({ status }) => status === 'on')
  await tab.person.post('/api/fox/logout')
  expect((await tab.until(({ status }) => status === 'off')).saved).toBe(FOX_LOGIN.name)

  await tab.person.post('/api/fox/forget')
  await tab.until(({ saved }) => !saved)
  expect(saved()).toBe(0)
})

test('запомненный пароль сменили: забываем его', async () => {
  await tab.login({ ...FOX_LOGIN, keep: true })
  await tab.until(({ status, saved }) => status === 'on' && saved)
  fox.password = 'changed-1'
  await tab.login({ saved: true })
  expect(await tab.until(({ status }) => status === 'off')).toMatchObject({ saved: null, flaw: 'password' })
  fox.password = FOX_LOGIN.password
})
