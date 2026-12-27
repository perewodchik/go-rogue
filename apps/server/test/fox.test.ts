// Fox целиком: вход, поиск, партия, обрывы.
import { expect, test } from 'vitest'
import { FOX_LOGIN } from '../../../tests/support/fake-fox.ts'
import { GAME, HALLS } from '../src/fox/names.ts'
import { fox, Tab, tab, useFoxTab } from './fox-tab.ts'

useFoxTab()

test('вход, залы и выход', async () => {
  await tab.login({ ...FOX_LOGIN, password: 'nope' })
  await tab.until(({ status, flaw }) => status === 'off' && flaw === 'password')
  await tab.login()
  const { user, halls, step } = await tab.until(({ status }) => status === 'on')
  expect(user).toEqual({ name: '小狐', grade: 20, bot: false, uid: 501 })
  expect(step).toBeNull()
  // Залы без часов, с захватом и со ставками не показываем.
  expect(halls.map(({ id, n, people }) => [id, n, people])).toEqual([
    [103, 9, 67],
    [104, 13, null],
    [100, 19, 6543],
    [101, 19, null],
  ])
  const steps = tab.views.map((view) => view.step).filter(Boolean)
  expect([...new Set(steps)]).toEqual(['login', 'server', 'halls'])
  expect(JSON.stringify(tab.views)).not.toContain(FOX_LOGIN.password)
  await tab.person.post('/api/fox/logout')
  await tab.until(({ status, halls }) => status === 'off' && !halls.length)
})

test('чужим и без входа нельзя', async () => {
  expect((await tab.act({ type: 'find', hall: 103 })).error).toBe('fox_off')
  expect((await tab.person.post('/api/fox/login', FOX_LOGIN, { Origin: 'https://evil.example' })).error).toBe(
    'origin',
  )
  expect((await tab.person.post('/api/fox/login', { name: 'a' })).error).toBe('json')
  await tab.login()
  await tab.until(({ status }) => status === 'on')
  expect((await tab.act({ type: 'find', hall: 105 })).error).toBe('terms')
  expect((await tab.act({ type: 'move', k: 0, p: 'aa' })).error).toBe('phase')
  // Другой браузер чужого сеанса не видит.
  const other = await new Tab().open()
  expect(other.now).toMatchObject({ status: 'off', user: null })
  other.close()
})

test('поиск: отмена, смена зала, никого нет, отказ', async () => {
  await tab.login()
  await tab.until(({ status }) => status === 'on')
  await tab.act({ type: 'find', hall: 103 })
  const { search } = await tab.until(({ search }) => search?.till)
  expect(search!.till! - search!.since).toBeGreaterThan(59_000)
  expect(fox.last(HALLS.search)!.message.number(1)).toBe(103)
  await tab.act({ type: 'find', hall: 100 })
  await expect.poll(() => fox.last(HALLS.search)!.message.number(1)).toBe(100)
  await tab.until(({ search }) => search?.hall === 100 && search.till)
  await tab.act({ type: 'stop' })
  await tab.until(({ search, missed }) => !search && !missed)
  expect(fox.seen.filter(({ id }) => id === HALLS.cancel)).toHaveLength(2)

  await tab.act({ type: 'find', hall: 100 })
  await tab.until(({ search }) => search?.till)
  fox.giveUpSearch()
  await tab.until(({ search, missed }) => !search && missed === 'nobody')
  fox.refuse.set(HALLS.search, 5)
  await tab.act({ type: 'find', hall: 100 })
  await tab.until(({ search, missed }) => !search && missed === 'refused')
})

test('партия: ходы, отказ хода, пас, сдача', async () => {
  await tab.play()
  expect(tab.now).toMatchObject({
    search: null,
    game: { id: '1790000000030042872', n: 9, komi: 7.5, me: 'B', turn: 'B', phase: 'play', valid: 11 },
  })
  expect(tab.now.game!.players.W).toEqual({ name: '围棋爱好者', grade: 21, bot: false })
  expect((await tab.act({ type: 'move', k: 3, p: 'cd' })).error).toBe('stale')
  expect((await tab.act({ type: 'move', k: 0, p: 'zz' })).error).toBe('point')
  await tab.act({ type: 'move', k: 0, p: 'cd' })
  await tab.until(({ game }) => game!.moves.length === 1 && !game!.busy)
  // c это третья колонка, d четвёртая строка: оба счёта от нуля.
  const sent = fox.last(GAME.move)!
  expect([1, 2, 3].map((field) => sent.message.number(field))).toEqual([2, 3, 1])
  expect(sent.server).toBe(42)
  expect((await tab.act({ type: 'move', k: 1, p: 'ee' })).error).toBe('turn')
  fox.play(4, 4)
  const { game } = await tab.until(({ game }) => game!.moves.length === 2)
  expect(game!.moves).toEqual([
    { c: 'B', p: 'cd' },
    { c: 'W', p: 'ee' },
  ])
  expect(game!.clock).toMatchObject({ run: 'B', stop: null, per: 20, W: { main: 50, periods: 3, byo: 20 } })
  expect((await tab.act({ type: 'move', k: 2, p: 'ee' })).error).toBe('illegal')

  fox.refuse.set(GAME.move, 7)
  await tab.act({ type: 'move', k: 2, p: 'aa' })
  await tab.until(({ game }) => !game!.busy && fox.last(GAME.move)!.message.number(1) === 0)
  expect(tab.now.game!.moves).toHaveLength(2)
  await tab.act({ type: 'pass', k: 2 })
  await tab.until(({ game }) => game!.moves.at(-1)!.p === null && game!.turn === 'W')
  await tab.act({ type: 'resign' })
  await tab.until(({ game }) => game!.phase === 'end')
  expect(tab.now.game!.result).toEqual({ winner: null, by: 'void', diff: null })
})

test('подсчёт: отказ, согласие, карта и итог', async () => {
  await tab.play()
  await tab.act({ type: 'count', k: 0 })
  await tab.until(({ game }) => game!.count?.stage === 'asked' && game!.clock.stop)
  fox.answerCount(false, 1)
  await tab.until(({ game }) => !game!.count && !game!.clock.stop)
  fox.askCount()
  await tab.until(({ game }) => game!.count?.stage === 'request')
  expect((await tab.act({ type: 'move', k: 0, p: 'aa' })).error).toBe('phase')
  await tab.act({ type: 'answer', yes: true })
  await tab.until(({ game }) => game!.count?.stage === 'wait')
  fox.offerCount(45, 1)
  const { game } = await tab.until(({ game }) => game!.count?.stage === 'offer')
  expect(game!.count).toMatchObject({ winner: 'B', points: { B: 45, W: 36 }, land: null })
  await tab.act({ type: 'answer', yes: true })
  await tab.until(({ game }) => game!.count?.stage === 'agreed')
  expect(fox.last(GAME.answer)!.message.number(2)).toBe(2)
  fox.finish(1, 825, 1)
  await tab.until(({ game }) => game!.phase === 'end')
  expect(tab.now.game!.result).toEqual({ winner: 'B', by: 'score', diff: 16.5 })
})

test('на большой доске Fox присылает карту земли, отказ от подсчёта проходит и с кодом ошибки', async () => {
  await tab.play({ size: 19, me: 2 })
  expect(tab.now.game).toMatchObject({ n: 19, me: 'W' })
  fox.offerCount(200, 2, `12${'0'.repeat(357)}21`)
  const { game } = await tab.until(({ game }) => game!.count?.land)
  expect(game!.count!.land).toEqual({ B: ['aa', 'ss'], W: ['ba', 'rs'] })
  fox.refuse.set(GAME.answer, 1)
  await tab.act({ type: 'answer', yes: false })
  await tab.until(({ game }) => !game!.count && !game!.busy)
})

test('обрыв: партия и доска возвращаются, даже если соперник сходил без нас', async () => {
  await tab.play()
  await tab.act({ type: 'move', k: 0, p: 'cc' })
  await tab.until(({ game }) => game!.moves.length === 1)
  fox.playSilently(4, 4)
  fox.drop()
  await tab.until(({ status }) => status === 'lost')
  expect(tab.now.game!.moves).toHaveLength(1)
  expect((await tab.act({ type: 'resign' })).error).toBe('fox_lost')
  await tab.until(({ status }) => status === 'on')
  expect(tab.now.game).toMatchObject({ turn: 'B', busy: null, moves: [{ p: 'cc' }, { p: 'ee' }] })
  // Партия кончилась, пока нас не было.
  fox.isPlaying = false
  fox.drop()
  await tab.until(({ status }) => status === 'lost')
  await tab.until(({ status }) => status === 'on')
  expect(tab.now.game).toMatchObject({ phase: 'end', result: { winner: null, by: 'other' } })
})

test('пропущенный ход находит пульс', async () => {
  await tab.play()
  await tab.act({ type: 'move', k: 0, p: 'cc' })
  await tab.until(({ game }) => game!.moves.length === 1)
  fox.playSilently(4, 4)
  await tab.until(({ game }) => game!.moves.length === 2)
  expect(fox.last(GAME.snapshot)).toBeTruthy()
})

test('соперник пропал, вернулся, просит ход назад; вошли в другом месте', async () => {
  await tab.play()
  fox.leaveFoe(90)
  await tab.until(({ game, now }) => game!.away && game!.away - now > 80_000)
  fox.returnFoe()
  await tab.until(({ game }) => !game!.away)
  fox.askUndo()
  await tab.until(({ game }) => game!.plea === 'undo')
  const { logins } = fox
  fox.kick()
  await tab.until(({ status, flaw, game }) => status === 'off' && flaw === 'kicked' && !game)
  await new Promise((done) => setTimeout(done, 1300))
  expect(fox.logins, 'после этого сами не входим').toBe(logins)
})

test('начатая раньше партия находится при входе', async () => {
  await tab.play()
  await tab.act({ type: 'move', k: 0, p: 'cc' })
  await tab.until(({ game }) => game!.moves.length === 1)
  await tab.person.post('/api/fox/logout')
  await tab.until(({ status }) => status === 'off')
  await tab.login()
  await tab.until(({ status }) => status === 'on')
  expect(tab.now.game).toMatchObject({ phase: 'play', turn: 'W', moves: [{ c: 'B', p: 'cc' }] })
})

test('просит соперник: отказ, возврат хода, ничья', async () => {
  await tab.play()
  expect((await tab.act({ type: 'reply', yes: true })).error).toBe('phase')
  await tab.act({ type: 'move', k: 0, p: 'cc' })
  await tab.until(({ game }) => game!.moves.length === 1)
  fox.play(4, 4)
  await tab.until(({ game }) => game!.moves.length === 2)

  fox.askUndo()
  await tab.until(({ game }) => game!.plea === 'undo')
  await tab.act({ type: 'reply', yes: false })
  await tab.until(({ game }) => !game!.plea && !game!.busy)
  expect(fox.last(GAME.undoReply)!.message.number(1)).toBe(0)
  expect(tab.now.game!.moves).toHaveLength(2)

  fox.askUndo()
  await tab.until(({ game }) => game!.plea === 'undo')
  await tab.act({ type: 'reply', yes: true })
  await tab.until(({ game }) => game!.moves.length === 1)
  expect(tab.now.game).toMatchObject({ turn: 'W', plea: null, busy: null })
  // После возврата партия идёт дальше.
  fox.play(5, 5)
  await tab.until(({ game }) => game!.moves.length === 2)

  fox.askDraw()
  await tab.until(({ game }) => game!.plea === 'draw')
  // Fox ответа не принял: просьба остаётся, ответить можно ещё раз.
  fox.refuse.set(GAME.drawReply, 7)
  await tab.act({ type: 'reply', yes: true })
  await tab.until(({ game }) => !game!.busy && game!.plea === 'draw')
  await tab.act({ type: 'reply', yes: true })
  const { game } = await tab.until(({ game }) => game!.phase === 'end')
  expect(game).toMatchObject({ result: { winner: null, by: 'score', diff: 0 }, plea: null, ask: null })
})

test('просим мы: возврат хода и ничья', async () => {
  await tab.play()
  expect((await tab.act({ type: 'undo', k: 0 })).error).toBe('undo_none')
  await tab.act({ type: 'move', k: 0, p: 'cc' })
  await tab.until(({ game }) => game!.moves.length === 1)
  expect((await tab.act({ type: 'undo', k: 0 })).error).toBe('stale')

  fox.refuse.set(GAME.undo, 7)
  await tab.act({ type: 'undo', k: 1 })
  await tab.until(({ game }) => !game!.busy)
  expect(tab.now.game!.ask).toBeNull()

  await tab.act({ type: 'undo', k: 1 })
  await tab.until(({ game }) => game!.ask === 'undo')
  expect(fox.last(GAME.undo)!.message.one(1).number(1)).toBe(1)
  expect((await tab.act({ type: 'draw', k: 1 })).error).toBe('phase')
  fox.replyUndo(false)
  await tab.until(({ game }) => !game!.ask)
  expect(tab.now.game!.moves).toHaveLength(1)

  await tab.act({ type: 'undo', k: 1 })
  await tab.until(({ game }) => game!.ask === 'undo')
  fox.replyUndo(true)
  await tab.until(({ game }) => !game!.moves.length)
  expect(tab.now.game).toMatchObject({ turn: 'B', ask: null })

  await tab.act({ type: 'move', k: 0, p: 'dd' })
  await tab.until(({ game }) => game!.moves.length === 1)
  await tab.act({ type: 'draw', k: 1 })
  await tab.until(({ game }) => game!.ask === 'draw')
  // Соперник просто пошёл дальше: это отказ.
  fox.play(4, 4)
  await tab.until(({ game }) => game!.moves.length === 2 && !game!.ask)
  await tab.act({ type: 'draw', k: 2 })
  await tab.until(({ game }) => game!.ask === 'draw')
  fox.replyDraw(true)
  await tab.until(({ game }) => game!.phase === 'end')
  expect(tab.now.game!.result).toMatchObject({ winner: null, by: 'score' })
})
