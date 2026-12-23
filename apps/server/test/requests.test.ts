import { connect } from 'node:net'
import { expect, test } from 'vitest'
import { Person } from './person.ts'
import { useServer } from './server.ts'

const server = useServer()

/** Запрос как есть: fetch сам исправляет пути и не даёт менять Host. */
function raw(path: string, host = `127.0.0.1:${server.port}`): Promise<string> {
  return new Promise((done) => {
    let answer = ''
    const socket = connect(server.port, '127.0.0.1', () =>
      socket.write(`GET ${path} HTTP/1.1\r\nHost: ${host}\r\nConnection: close\r\n\r\n`),
    )
    socket.on('data', (part) => (answer += String(part)))
    socket.on('close', () => done(answer))
  })
}
const statusOf = (answer: string) => Number(answer.split(' ')[1])

test('чужой сайт ничего не изменит', async () => {
  const person = new Person(server)
  const terms = { n: 9, komi: 6.5 }
  for (const head of [
    { Origin: 'https://evil.example' },
    { Origin: 'null' },
    { 'Sec-Fetch-Site': 'cross-site' },
  ] as Record<string, string>[])
    expect((await person.post('/api/games', terms, head)).error).toBe('origin')
  const headers = { 'Content-Type': 'application/json' }
  const bare = await fetch(`${server.url}/api/games`, { method: 'POST', headers, body: '{}' })
  expect(bare.status).toBe(403)
  expect(statusOf(await raw('/api/info', 'evil.example'))).toBe(421)
})

test('кривые запросы', async () => {
  const person = new Person(server)
  const terms = { n: 9, komi: 6.5 }
  expect((await person.post('/api/games', terms, { 'Content-Type': 'text/plain' })).status).toBe(415)
  expect((await person.post('/api/games', '{oops')).error).toBe('json')
  expect((await person.post('/api/games', '[1]')).error).toBe('json')
  expect((await person.post('/api/games', { x: 'y'.repeat(9000) })).error).toBe('big')
  expect((await person.post('/api/nothing')).status).toBe(404)
  expect((await person.get('/api/games/:id')).status).toBe(404)
  expect((await person.get('/api/games/zzzzzzzzzz')).error).toBe('none')
  for (const bad of [
    { n: 10 },
    { komi: 0.3 },
    { komi: 'x' },
    { handicap: 6 },
    { clock: '__proto__' },
    { clock: 'toString' },
    { color: 'red' },
  ])
    expect((await person.post('/api/games', { ...terms, ...bad })).error, JSON.stringify(bad)).toBe('terms')
})

test('файлы: приложение открыто', async () => {
  for (const path of ['/', '/index.html', '/js/core/go.js', '/css/base.css', '/art/mika.webp']) {
    const answer = await raw(path)
    expect(statusOf(answer), path).toBe(200)
    expect(answer).toMatch(/X-Content-Type-Options: nosniff/i)
    expect(answer).toMatch(/Content-Security-Policy: default-src 'self'/i)
  }
  expect(await raw('/')).toMatch(/tropa-server/)
})

test('файлы: остальное закрыто', async () => {
  for (const path of [
    '/server/server.mjs',
    '/SERVER/server.mjs',
    '/server/data/tropa.db',
    '/Server./server.mjs',
    '/server%2Fserver.mjs',
    '/js/../server/server.mjs',
    '/js/%2e%2e/server/server.mjs',
    '/..%2f..%2fREADME.md',
    '/..%5c..%5cREADME.md',
    '/../../../docs/04-server.md',
    '/js/..\\server\\server.mjs',
    '/server/server.mjs::$DATA',
    '/SERVER~1/server.mjs',
    '/tools/i18n.mjs',
    '/art/raw/mika.png',
    '/art/RAW/mika.png',
    '/review/player.md',
    '/.git/config',
    '/server/.gitignore',
    '/js/',
    '/js',
    '/README.md',
    '/index.html%00.js',
    '/%',
    '//server/server.mjs',
    '/C:/Windows/win.ini',
    '/start.cmd',
  ])
    expect(statusOf(await raw(path)), path).toBe(404)
})
