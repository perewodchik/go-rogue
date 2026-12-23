import type { HistoryItem } from '@tropa/protocol'
import { expect, test } from 'vitest'
import { newLogin, newPassword, Person } from './person.ts'
import { useServer } from './server.ts'
import { playLine, seatTwo } from './table.ts'

const server = useServer()
const rec = {
  komi: 0.5,
  me: 'B',
  setup: { b: [], w: [] },
  log: [
    ['B', 'cc'],
    ['W', 'gg'],
    ['B', null],
  ],
}

test('гость становится аккаунтом: партии и прогресс с ним', async () => {
  const pair = await seatTwo(server)
  const { anna, boris } = pair
  await playLine(pair, 'cc gg')
  expect((await pair.black('resign'))['game'].result.winner).toBe('W')
  const before = (await anna.get('/api/history'))['items']
  expect(before).toEqual([expect.objectContaining({ kind: 'guest', won: false, who: 'Борис' })])

  const { game: open } = await anna.post('/api/games', { n: 13, komi: 6.5, color: 'random' })
  const bot = { id: 'botgame001', kind: 'bot', foe: 'mika', won: true, sum: 'Вы 45, Мика 36', n: 9, rec }
  const games = [
    { ...bot, at: Date.now() - 1000 },
    { kind: 'bot', n: 9, sum: 'без записи' },
  ]
  const form = { login: newLogin('anna'), password: newPassword(), name: 'Анна', state: { games } }
  expect((await anna.post('/api/auth/register', form)).status).toBe(200)
  expect(anna.cookies['tropa_g']).toBe(undefined)
  const history = await anna.get('/api/history')
  expect(history['items'].map(({ kind }: HistoryItem) => kind).sort()).toEqual(['bot', 'guest'])
  expect(history['kinds']).toEqual({ bot: 1, guest: 1 })
  expect((await anna.get(`/api/games/${open.id}`))['game'].mine).toBe(true)
  const [borisGame] = (await boris.get('/api/history'))['items']
  expect(borisGame.kind, 'для соперника это теперь человек с аккаунтом').toBe('friend')

  const seen = await new Person(server).get('/api/games/botgame001')
  expect(seen['record']).toMatchObject({ mine: false, foe: 'mika', pos: { b: 'cc', w: 'gg' } })
  expect(seen['record'].rec.log).toHaveLength(3)
  expect(JSON.stringify(seen)).not.toContain('"owner"')
})

test('записи с OGS: лишнее не берём, повтор не двоится', async () => {
  const [anna, boris] = [new Person(server), new Person(server)]
  await anna.post('/api/auth/register', { login: newLogin('anna'), password: newPassword() })
  const list = async (): Promise<HistoryItem[]> => (await anna.get('/api/history?kind=ogs'))['items']

  const bad = { kind: 'ogs', who: 'x', won: true, n: 19, url: 'javascript:alert(1)', rec }
  expect((await anna.post('/api/history', bad)).status).toBe(200)
  const [first, ...rest] = await list()
  expect(rest).toEqual([])
  expect(first!.url).toBe(undefined)

  const good = {
    id: 'ogs-77',
    kind: 'ogs',
    who: 'kata',
    won: true,
    n: 9,
    sum: { t: '{foe} сдаётся', v: { foe: 'kata', junk: { a: 1 } } },
    url: 'https://online-go.com/game/77',
    rec: { ...rec, black: { name: 'я', rank: 12.5 }, white: { name: '<b>kata</b>', rank: '3 дан' } },
  }
  expect((await anna.post('/api/history', good))['id']).toBe('ogs-77')
  await anna.post('/api/history', good)
  const items = await list()
  expect(items).toHaveLength(2)
  expect(items[0]!.sum).toEqual({ t: '{foe} сдаётся', v: { foe: 'kata', junk: '' } })
  expect((await boris.get('/api/games/ogs-77'))['record'].rec.black.rank).toBe(12.5)
})

test('аккаунт удалён: у соперника партия остаётся без имени', async () => {
  const pair = await seatTwo(server)
  const { anna, boris, id } = pair
  const password = newPassword()
  await anna.post('/api/auth/register', { login: newLogin('anna'), password, name: 'Анна' })
  await playLine(pair, 'cc gg cg')
  await anna.post('/api/auth/delete', { password })
  const { game } = await boris.get(`/api/games/${id}`)
  expect(game).toMatchObject({ phase: 'end', result: { winner: 'W', by: 'resign' } })
  expect(game.players.B).toMatchObject({ kind: 'gone', name: '' })
  const [item] = (await boris.get('/api/history'))['items']
  expect(item).toMatchObject({ who: '', gone: true, won: true })
})
