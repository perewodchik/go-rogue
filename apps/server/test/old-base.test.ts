// База самых первых версий, без номера: открывается как есть, рядом остаётся её копия.
import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { afterAll, expect, test } from 'vitest'
import { MIGRATIONS } from '../src/store/schema.ts'
import { TestServer } from './server.ts'

const [old, fresh] = [new TestServer(), new TestServer()]
afterAll(async () => {
  for (const server of [old, fresh]) {
    await server.stop()
    server.clean()
  }
})
const copies = (server: TestServer) => readdirSync(server.data).filter((name) => name.includes('before'))

function look(file: string) {
  const db = new DatabaseSync(join(old.data, file), { readOnly: true })
  const version = db.prepare('PRAGMA user_version').get()!['user_version']
  const users = db.prepare('SELECT count(*) AS k FROM users').get()!['k']
  db.close()
  return { version, users }
}

test('база без номера получает новый вид, копия остаётся одна', async () => {
  const db = new DatabaseSync(join(old.data, 'tropa.db'))
  db.exec(MIGRATIONS[0]!)
  db.prepare(
    `INSERT INTO users (login, key, name, face, lang, pass, created) VALUES ('алена', 'алена', 'Алёна', 'a', 'ru', 'x', 1)`,
  ).run()
  db.close()
  await Promise.all([old.start(), fresh.start()])
  expect(look('tropa.db')).toEqual({ version: MIGRATIONS.length, users: 1 })
  expect(look('tropa-before-v1.db')).toEqual({ version: 0, users: 1 })
  await old.stop()
  await old.start()
  expect(copies(old)).toHaveLength(1)
  expect(copies(fresh)).toHaveLength(0)
})
