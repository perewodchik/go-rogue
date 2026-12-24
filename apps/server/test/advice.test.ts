import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { afterEach, expect, test } from 'vitest'
import { findKatago } from '../src/advice/places.ts'
import { fromGtp, toGtp } from '../src/advice/query.ts'
import { Person } from './person.ts'
import { TestServer } from './server.ts'

const FAKE = resolve(import.meta.dirname, 'fake-katago.mjs')
const position = { size: 9, black: ['aa'], white: ['ba'], turn: 'B', ko: null, komi: 6.5 }
let server: TestServer

async function visitor(env: Record<string, string>): Promise<Person> {
  server = new TestServer()
  await server.start('new', env)
  return new Person(server)
}
afterEach(async () => {
  await server.stop()
  server.clean()
})

test('совет: лучшие ходы, запрет ко и ответы по порядку вопросов', async () => {
  const person = await visitor({ TROPA_KATAGO: FAKE, TROPA_KATAGO_MODEL: FAKE })
  const { advice } = await person.post('/api/advice', {
    visits: 50,
    positions: [position, { ...position, ko: 'ca', size: 5 }],
  })
  expect(advice).toEqual([
    {
      win: 0.7,
      lead: 3,
      moves: [
        { point: 'ca', visits: 50, win: 0.75, lead: 3.5 },
        { point: null, visits: 5, win: 0.25, lead: -4 },
      ],
    },
    expect.objectContaining({ moves: [expect.objectContaining({ point: 'da' }), expect.anything()] }),
  ])
})

test('чужую чепуху программе не передаём', async () => {
  const person = await visitor({ TROPA_KATAGO: FAKE, TROPA_KATAGO_MODEL: FAKE })
  const bad = [
    { ...position, size: 40 },
    { ...position, black: ['zz'] },
    { ...position, white: ['aa'] },
    { ...position, turn: 'X' },
    { ...position, komi: 'много' },
    null,
  ]
  for (const one of bad)
    expect((await person.post('/api/advice', { visits: 50, positions: [one] })).error).toBe('json')
  expect((await person.post('/api/advice', { visits: 1e6, positions: [position] })).error).toBe('json')
})

test('программа упала или её нет: советов нет, сервер живёт', async () => {
  const person = await visitor({ TROPA_KATAGO: FAKE, TROPA_KATAGO_MODEL: FAKE })
  const ask = (komi: number) => person.post('/api/advice', { visits: 50, positions: [{ ...position, komi }] })
  expect((await ask(13)).advice).toBeNull()
  // Следующий вопрос запускает её заново.
  expect((await ask(6.5)).advice).toHaveLength(1)
  await server.stop()
  await server.start('new')
  expect((await ask(6.5)).advice).toBeNull()
})

test.each(['katago', 'katago.exe'])('своя папка: %s находится сам, без сети не считается', (name) => {
  const home = mkdtempSync(join(tmpdir(), 'tropa-katago-'))
  const program = resolve(home, 'bin', name)
  mkdirSync(resolve(home, 'bin'))
  writeFileSync(program, '')
  expect(findKatago({}, home)).toBeNull()
  writeFileSync(resolve(home, 'model.bin.gz'), '')
  expect(findKatago({}, home)).toEqual({ program, model: resolve(home, 'model.bin.gz') })
  expect(findKatago({ TROPA_KATAGO: 'off' }, home)).toBeNull()
  rmSync(home, { recursive: true })
})

test('пункты: у KataGo нет буквы I, ряды считаются снизу', () => {
  expect(toGtp('ia', 9)).toBe('J9')
  expect(fromGtp('J9', 9)).toBe('ia')
  expect(fromGtp('A1', 19)).toBe('as')
  expect(fromGtp('pass', 9)).toBeNull()
})
