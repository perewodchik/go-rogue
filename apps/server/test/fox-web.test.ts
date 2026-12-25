// Законченные партии с сайта Fox: список по нику и запись.
import type { FoxPast } from '@tropa/protocol'
import { afterAll, beforeAll, expect, test } from 'vitest'
import { FakeFoxWeb, FOX_UID } from '../../../tests/support/fake-fox-web.ts'
import { TestServer } from './server.ts'

const server = new TestServer()
let web: FakeFoxWeb
beforeAll(async () => {
  web = await FakeFoxWeb.open()
  await server.start('new', { TROPA_FOX_WEB: web.url })
})
afterAll(async () => {
  await server.stop()
  await web.close()
  server.clean()
})
const ask = async (path: string, from = server) => {
  const response = await fetch(`${from.url}/api/fox/${path}`)
  return { status: response.status, body: (await response.json()) as unknown }
}

test('партии по нику: очки, коми и сила, потом следующая страница', async () => {
  const first = (await ask('games?name=tester')).body as FoxPast
  expect(first).toMatchObject({ name: '小狐', more: '1031' })
  expect(first.games).toHaveLength(100)
  expect(first.games[0]).toEqual({
    id: '1130',
    n: 9,
    komi: 7.5,
    handicap: 0,
    players: {
      B: { name: '小狐', grade: 20, bot: false },
      W: { name: '围棋爱好者', grade: 108, bot: false },
    },
    count: 3,
    // 1,75 камня по китайскому счёту это 3,5 очка.
    result: { winner: 'B', by: 'score', diff: 3.5 },
    at: (1_790_000_000 + 130 * 86400) * 1000,
  })
  expect(first.games[1]).toMatchObject({ komi: 6.5, result: { winner: 'W', by: 'score', diff: 2.5 } })
  expect(first.games[2]).toMatchObject({ result: { winner: 'B', by: 'resign', diff: null } })
  const rest = (await ask(`games?name=tester&after=${first.more}`)).body as FoxPast
  expect(rest.more).toBeNull()
  expect(rest.games.map(({ id }) => id).slice(0, 2)).toEqual(['1030', '1029'])
  expect(web.heard.at(-1)).toContain(`dstuid=${FOX_UID}`)
})

test('запись партии', async () => {
  expect((await ask('record?id=1130')).body).toMatchObject({
    sgf: expect.stringContaining('B[ee]') as string,
  })
  expect(await ask('record?id=1')).toMatchObject({ status: 404, body: { error: 'none' } })
})

test('нет такого ника, кривые номера, сайт молчит', async () => {
  expect(await ask('games?name=nobody')).toMatchObject({ status: 404, body: { error: 'fox_unknown' } })
  const asked = web.heard.length
  for (const path of ['games', 'games?name=%20', 'games?name=a&after=1x', 'record', 'record?id=1%26x=2'])
    expect((await ask(path)).body, path).toMatchObject({ error: 'json' })
  expect(web.heard, 'до Fox это не дошло').toHaveLength(asked)
  web.isBroken = true
  expect(await ask('games?name=tester')).toMatchObject({ status: 502, body: { error: 'fox_silent' } })
  web.isBroken = false
})

test('Fox выключен: сайт не спрашиваем', async () => {
  const closed = new TestServer()
  await closed.start()
  expect(await ask('games?name=tester', closed)).toMatchObject({ status: 404, body: { error: 'none' } })
  await closed.stop()
  closed.clean()
})
