import { expect, test } from 'vitest'
import { finalStones } from '../src/games/position.ts'
import { Person } from './person.ts'
import { useServer } from './server.ts'
import { player, playLine, seatTwo } from './table.ts'

const server = useServer()

test('ходы: очередь, взятие, ко, третий только смотрит', async () => {
  const pair = await seatTwo(server)
  const { id, black, white, anna, boris } = pair
  const third = new Person(server)
  const eye = await third.watch(id)
  const [annaSees, borisSees] = [await anna.watch(id), await boris.watch(id)]
  await eye.until((game) => game.watching === 1 && !!game.players.B?.on && !!game.players.W?.on)
  expect(eye.seen.at(-1)!.you).toBe(null)
  expect((await white('move', { p: 'ee' })).error).toBe('turn')
  expect((await third.post(`/api/games/${id}/do`, { type: 'move', k: 0, p: 'ee' })).error).toBe('seat')
  expect((await third.post(`/api/games/${id}/join`, {})).error).toBe('taken')
  expect((await black('move', { p: 'zz' })).error).toBe('point')
  expect((await black('move', { p: 'ej' })).error).toBe('point')

  await playLine(pair, 'dd ed ce fe df ef gg de') // белые вошли в de и поставят ко
  expect((await black('move', { p: 'dd' }))['why']).toBe('busy')
  expect((await anna.post(`/api/games/${id}/do`, { type: 'move', k: 2, p: 'aa' })).error).toBe('stale')
  const { status, game } = await black('move', { p: 'ee' })
  expect(status).toBe(200)
  const log = game.moves.map(({ c, p }: { c: string; p: string }) => [c, p])
  expect(finalStones(9, { b: [], w: [] }, log).w.match(/../g), 'чёрные сняли de').not.toContain('de')
  expect(await white('move', { p: 'de' })).toMatchObject({ error: 'illegal', why: 'ko' })
  await white('move', { p: 'hh' })
  await black('move', { p: 'hg' })
  expect((await white('move', { p: 'de' })).status, 'после ходов в другом месте ко можно взять').toBe(200)
  await annaSees.until((seen) => seen.moves.length === 12)
  await borisSees.until((seen) => seen.moves.length === 12)
  for (const stream of [eye, annaSees, borisSees]) stream.stop()
})

test('конец партии: пасы, мёртвые камни, согласие, счёт', async () => {
  const pair = await seatTwo(server)
  const { black, white } = pair
  await playLine(pair, 'dd ed ce fe df ef gg de ee hh hg de')
  let { game } = await playLine(pair, '- -')
  expect(game.phase).toBe('score')
  expect((await black('move', { p: 'aa' })).error).toBe('phase')
  ;({ game } = await black('resume'))
  expect(game).toMatchObject({ phase: 'play', turn: 'B' })
  ;({ game } = await playLine(pair, '- -'))
  expect(game.phase, 'после «играть дальше» снова нужны два паса').toBe('score')

  const { marks, dead } = game
  const marked = await white('dead', { p: 'hh' })
  expect(marked['game'].dead.includes('hh')).toBe(!dead.includes('hh'))
  const old = await black('agree', { marks })
  expect(old.error, 'согласие с прежними отметками не считается').toBe('stale')
  await black('agree')
  ;({ game } = await white('dead', { p: 'hh' }))
  expect(game.agreed, 'правка сбрасывает согласие').toEqual({ B: false, W: false })
  if (!game.dead.includes('hh')) await black('dead', { p: 'hh' })
  await black('agree')
  ;({ game } = await white('agree'))
  expect(game).toMatchObject({ phase: 'end', result: { by: 'score', count: { W: { komi: 6.5 } } } })
  const { count, diff, winner } = game.result
  expect(diff).toBe(Math.abs(count.B.all - count.W.all))
  expect(winner).toBe(count.B.all > count.W.all ? 'B' : 'W')
})

test('после партии: разговор, ещё раз, соперник вышел', async () => {
  const pair = await seatTwo(server)
  const { id, black, white, anna, boris } = pair
  const third = new Person(server)
  const [eye, annaSees, borisSees] = [await third.watch(id), await anna.watch(id), await boris.watch(id)]
  await playLine(pair, 'cc gg')
  await black('resign')
  await eye.until((seen) => seen.phase === 'end')
  expect((await black('say', { t: 'Спасибо за партию' })).status).toBe(200)
  await borisSees.until((seen) => seen.talk.length === 1)
  expect(eye.seen.at(-1)!.talk.length, 'разговор видят только игроки').toBe(0)

  const { next } = (await black('again'))['game']
  expect(next).toBeTruthy()
  expect((await third.post(`/api/games/${next}/join`, {})).error).toBe('taken')
  expect((await white('again'))['game'].next).toBe(next)
  expect((await boris.post(`/api/games/${next}/join`, {}))['you'], 'цвета поменялись').toBe('B')
  borisSees.stop()
  await annaSees.until((seen) => !seen.players.W?.on, 9000)
  annaSees.stop()
  eye.stop()
})

test('возврат хода и фора', async () => {
  const { game, black, white } = await seatTwo(server, { handicap: 3, komi: 0.5 })
  expect(game.setup.b).toHaveLength(3)
  expect(game.turn).toBe('W')
  expect((await black('undo')).error).toBe('undo_none')
  await white('move', { p: 'ee' })
  await black('move', { p: 'ef' })
  await white('move', { p: 'ed' })
  expect((await black('undo'))['game'].undo).toEqual({ by: 'B', to: 1 })
  expect((await black('undo-yes')).error, 'сам себе не разрешаешь').toBe('undo_none')
  expect((await white('undo-no'))['game'].undo).toBe(null)
  expect((await black('undo')).error).toBe('undo_refused')
  await black('move', { p: 'fe' })
  await black('undo')
  const back = (await white('undo-yes'))['game']
  expect(back.moves).toHaveLength(3)
  expect(back.turn).toBe('B')
  expect((await black('cancel')).error).toBe('late')
  expect((await black('resign'))['game'].result.by).toBe('resign')
})

test('отмена и приглашение', async () => {
  const { black, anna } = await seatTwo(server)
  expect((await black('resign')).error).toBe('early')
  expect((await black('cancel'))['game'].result.by).toBe('cancel')
  expect((await anna.get('/api/history'))['items'], 'отменённой партии в истории нет').toEqual([])

  const host = new Person(server)
  const { game } = await host.post('/api/games', { n: 19, komi: 6.5, color: 'random', clock: '10+5' })
  expect(game).toMatchObject({ you: null, mine: true })
  expect((await host.post(`/api/games/${game.id}/join`, {})).error).toBe(undefined)
  expect((await host.get(`/api/games/${game.id}`))['game'].phase, 'сам к себе не сядешь').toBe('wait')
  expect((await host.get('/api/games'))['items']).toHaveLength(1)
  expect((await host.post(`/api/games/${game.id}/do`, { type: 'cancel' }))['game'].phase).toBe('end')
})

test('перезапуск: партия и вход на месте', async () => {
  const pair = await seatTwo(server, { clock: '10+5' })
  await playLine(pair, 'cc gg cg')
  await server.stop()
  await server.start()
  const { game } = await pair.anna.get(`/api/games/${pair.id}`)
  expect(game).toMatchObject({ you: 'B', clock: { run: 'W' } })
  expect(game.moves).toHaveLength(3)
  expect((await player(pair.boris, pair.id)('move', { p: 'gc' })).status).toBe(200)
})
