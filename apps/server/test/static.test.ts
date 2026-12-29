// Адреса приложения без «#»: на /trail/temple сервер отдаёт ту же страницу, что и в корне.
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, expect, test } from 'vitest'
import { staticFiles } from '../src/http/static.ts'

const site = mkdtempSync(join(tmpdir(), 'tropa-site-'))
writeFileSync(
  join(site, 'index.html'),
  '<head><link href="./app.webmanifest"></head><script src="./assets/a.js"></script>',
)
const serveFile = staticFiles(site)
const server = createServer((req, res) => serveFile(req, res, req.url!))
beforeAll(() => new Promise<void>((ready) => void server.listen(0, '127.0.0.1', ready)))
afterAll(async () => {
  await new Promise((done) => server.close(done))
  rmSync(site, { recursive: true, force: true })
})
const load = (path: string) => fetch(`http://127.0.0.1:${(server.address() as AddressInfo).port}${path}`)

test.each([
  ['/', './'],
  ['/index.html', './'],
  ['/trail', './'],
  ['/trail/temple', '../'],
  ['/trail/2.12', '../'],
  ['/trail/temple/2.12', '../../'],
  ['/trail/', '../'],
  ['/g/k7m2xq9fbd', '../'],
  ['/book/manual/c2', '../../'],
  ['/me/%D0%B0', '../'],
])('%s: страница ищет свои файлы от корня', async (path, root) => {
  const text = await load(path).then((answer) => answer.text())
  expect(text).toContain(`href="${root}app.webmanifest"`)
  expect(text).toContain(`src="${root}assets/a.js"`)
  expect(text).toContain('<meta name="tropa-server" content="2">')
})

test.each(['/nowhere', '/trails', '/Trail', '/trail/app.webmanifest', '/trail/../x', '/js/trail'])(
  '%s: такой страницы нет',
  async (path) => expect((await load(path)).status).toBe(404),
)

test('веса нейросети отдаются: без них не считается оценка и не ставится работа без сети', async () => {
  writeFileSync(join(site, 'net.bin'), new Uint8Array([1, 2, 3]))
  const answer = await load('/net.bin')
  expect([answer.status, answer.headers.get('content-type')]).toEqual([200, 'application/octet-stream'])
  expect((await answer.arrayBuffer()).byteLength).toBe(3)
})
