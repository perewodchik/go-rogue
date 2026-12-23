// Проверка сервера: node server/test.mjs. Своя временная папка данных и свой порт, настоящие данные не трогает.
import assert from 'node:assert/strict'
import { execFileSync, fork } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { connect } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, before, test } from 'node:test'
import { DatabaseSync } from 'node:sqlite'
import { fileURLToPath } from 'node:url'
import * as R from './lib/rules.mjs'

const PORT = 20000 + Math.floor(Math.random() * 20000), BASE = `http://127.0.0.1:${PORT}`, DATA = mkdtempSync(join(tmpdir(), 'tropa-test-')), at = f => fileURLToPath(new URL(f, import.meta.url)); let proc
const secret = () => randomBytes(9).toString('base64url'), nick = p => p + randomBytes(3).toString('hex')
const boot = () => new Promise((ok, no) => { proc = fork(at('server.mjs'), [String(PORT), '--data', DATA], { stdio: ['ignore', 'pipe', 'inherit', 'ipc'] }); proc.stdout.on('data', d => { if (/Тропа го/.test(d)) ok() }); proc.on('exit', c => no(new Error('сервер вышел: ' + c))) })
const halt = () => new Promise(ok => { proc.removeAllListeners('exit'); proc.on('exit', ok); proc.send('stop') })
before(boot); after(async () => { await halt(); if (process.env.TROPA_KEEP) console.log('Данные проверки остались в ' + DATA); else rmSync(DATA, { recursive: true, force: true }) }) // TROPA_KEEP=1: не удалять, чтобы посмотреть

class Man { // браузер: помнит cookie, ставит Origin
  constructor() { this.jar = {} }
  async ask(method, path, body, head = {}) {
    const r = await fetch(BASE + path, { method, headers: { Cookie: Object.entries(this.jar).map(([k, v]) => `${k}=${v}`).join('; '), ...(method !== 'GET' && { Origin: BASE, 'Content-Type': 'application/json' }), ...head }, body: method === 'GET' ? undefined : typeof body === 'string' ? body : JSON.stringify(body || {}) })
    this.last = r; for (const c of r.headers.getSetCookie()) { const [k, v] = c.split(';')[0].split('='); if (/Max-Age=0/.test(c)) delete this.jar[k]; else this.jar[k] = v } return { s: r.status, ...(await r.json().catch(() => ({}))) }
  }
  get(p) { return this.ask('GET', p) } post(p, b, h) { return this.ask('POST', p, b, h) }
  async watch(id) { // поток событий
    const stop = new AbortController(), r = await fetch(`${BASE}/api/games/${id}/events`, { signal: stop.signal, headers: { Cookie: Object.entries(this.jar).map(([k, v]) => `${k}=${v}`).join('; ') } }), seen = []; let buf = ''
    ;(async () => { try { for await (const c of r.body) { buf += Buffer.from(c).toString(); let i; while ((i = buf.indexOf('\n\n')) >= 0) { const l = buf.slice(0, i); buf = buf.slice(i + 2); if (l.startsWith('data: ')) seen.push(JSON.parse(l.slice(6))) } } } catch { /* закрыли */ } })()
    return { seen, stop: () => stop.abort(), until: async (f, ms = 8000) => { for (const t = Date.now(); Date.now() - t < ms;) { const x = seen.at(-1); if (x && f(x)) return x; await new Promise(r => setTimeout(r, 20)) } assert.fail('событие не пришло') } }
  }
}
const player = (m, id) => { let k = 0; return { set k(v) { k = v }, do: async (type, x = {}) => { const g = (await m.get(`/api/games/${id}`)).game; return m.post(`/api/games/${id}/do`, { type, k: g.moves.length, marks: g.marks, ...x }) } } }
const both = async (opts = {}) => { const a = new Man(), b = new Man(), { game } = await a.post('/api/games', { n: 9, komi: 6.5, handicap: 0, color: 'black', clock: 'none', name: 'Анна', ...opts }), j = await b.post(`/api/games/${game.id}/join`, { name: 'Борис' }); assert.equal(j.s, 200); return { a, b, id: game.id, A: player(a, game.id), B: player(b, game.id), game: j.game } }
const line = async (g, s) => { let x; for (const [i, p] of s.split(' ').entries()) { x = await (i % 2 ? g.B : g.A).do(p === '-' ? 'pass' : 'move', { p }); assert.equal(x.s, 200, `${p}: ${x.error} ${x.why || ''}`) } return x.game }

test('аккаунт: регистрация, вход, сессии, смена пароля, удаление', async () => {
  const m = new Man(), login = nick('Olga'), p1 = secret(), p2 = secret(); assert.equal((await m.get('/api/me')).me, null)
  for (const [bad, code] of [[{ login: 'ab', password: p1 }, 'login_form'], [{ login: 'Аnna', password: p1 }, 'login_form'], [{ login: 'a b c', password: p1 }, 'login_form'], [{ login, password: '1234567' }, 'password_short'], [{ login, password: '12345678' }, 'password_weak'], [{ login, password: 'x'.repeat(300) }, 'password_long']]) assert.equal((await m.post('/api/auth/register', bad)).error, code)
  const r = await m.post('/api/auth/register', { login, password: p1, name: '  Ольга\u202e  П. ', face: 'hero-b', state: { done: { 0.01: 1 } } }); assert.equal(r.s, 200); assert.equal(r.me.name, 'Ольга П.'); assert.equal(r.rev, 1)
  const c = m.last.headers.getSetCookie()[0]; assert.match(c, /HttpOnly/); assert.match(c, /SameSite=Lax/); assert.doesNotMatch(c, /Secure/)
  assert.equal((await new Man().post('/api/auth/register', { login: login.toUpperCase(), password: p1 })).error, 'login_taken')
  const n = new Man(), l = await n.post('/api/auth/login', { login: login.toLowerCase(), password: p1 }); assert.equal(l.s, 200); assert.deepEqual(l.state.done, { 0.01: 1 }); assert.ok(!('pass' in l.me) && !('id' in l.me))
  const db = new DatabaseSync(join(DATA, 'tropa.db'), { readOnly: true }); assert.match(db.prepare('SELECT pass FROM users WHERE login = ?').get(login).pass, /^scrypt\$/); assert.equal(db.prepare('SELECT count(*) k FROM sessions WHERE hash = ?').get(n.jar.tropa_s).k, 0, 'ключ сессии не лежит в базе'); db.close()
  assert.equal((await n.post('/api/auth/password', { old: 'неверный-пароль', new: p2 })).error, 'password_bad'); assert.equal((await n.post('/api/auth/password', { old: p1, new: p2 })).s, 200)
  assert.equal((await m.get('/api/me')).me, null, 'другие устройства вышли'); assert.ok((await n.get('/api/me')).me); assert.equal((await m.post('/api/auth/login', { login, password: p1 })).error, 'login_bad'); assert.equal((await m.post('/api/auth/login', { login, password: p2 })).s, 200)
  await m.post('/api/auth/logout', { all: true }); assert.equal((await n.get('/api/me')).me, null); await m.post('/api/auth/login', { login, password: p2 })
  assert.equal((await m.post('/api/auth/delete', { password: p1 })).error, 'password_bad'); assert.equal((await m.post('/api/auth/delete', { password: p2 })).s, 200); assert.equal((await n.post('/api/auth/login', { login, password: p2 })).error, 'login_bad')
})

test('подбор пароля: пауза после пяти ошибок, незнакомый логин не отличить', async () => {
  const m = new Man(), login = nick('petr'), p = secret(); await m.post('/api/auth/register', { login, password: p }); const x = new Man()
  const many = await Promise.all(Array.from({ length: 9 }, () => x.post('/api/auth/login', { login, password: secret() }))); assert.equal(many.filter(r => r.error === 'login_bad').length, 5, 'пачка запросов паузу не обходит'); assert.equal(many.filter(r => r.s === 429 && r.wait > 0).length, 4)
  assert.equal((await x.post('/api/auth/login', { login, password: p })).error, 'slow'); const a = await new Man().post('/api/auth/login', { login: nick('nobody'), password: p }); assert.equal(a.error, 'login_bad'); assert.equal(a.s, 401)
})

test('чужой сайт и кривые запросы', async () => {
  const m = new Man(), body = { n: 9, komi: 6.5 }
  for (const h of [{ Origin: 'https://evil.example' }, { Origin: 'null' }, { 'Sec-Fetch-Site': 'cross-site' }]) assert.equal((await m.post('/api/games', body, h)).error, 'origin')
  const bare = await fetch(BASE + '/api/games', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }); assert.equal(bare.status, 403)
  assert.equal((await m.post('/api/games', body, { 'Content-Type': 'text/plain' })).s, 415); assert.equal((await m.post('/api/games', '{oops')).error, 'json'); assert.equal((await m.post('/api/games', '[1]')).error, 'json'); assert.equal((await m.post('/api/games', JSON.stringify({ x: 'y'.repeat(9000) }))).error, 'big')
  assert.equal((await m.post('/api/nothing')).s, 404); assert.equal((await m.get('/api/games/zzzzzzzzzz')).error, 'none'); for (const bad of [{ n: 10 }, { komi: 0.3 }, { komi: 'x' }, { handicap: 6 }, { clock: '__proto__' }, { clock: 'toString' }, { color: 'red' }]) assert.equal((await m.post('/api/games', { ...body, ...bad })).error, 'terms', JSON.stringify(bad))
  const host = await new Promise(ok => { const s = connect(PORT, '127.0.0.1', () => s.write('GET /api/info HTTP/1.1\r\nHost: evil.example\r\nConnection: close\r\n\r\n')); let d = ''; s.on('data', x => { d += x }); s.on('close', () => ok(d)) }); assert.match(host, /^HTTP\/1.1 421/)
})

test('файлы: приложение открыто, остальное закрыто', async () => {
  const get = path => new Promise(ok => { const s = connect(PORT, '127.0.0.1', () => s.write(`GET ${path} HTTP/1.1\r\nHost: 127.0.0.1:${PORT}\r\nConnection: close\r\n\r\n`)); let d = ''; s.on('data', x => { d += x }); s.on('close', () => ok({ s: +d.split(' ')[1], d })) })
  for (const p of ['/', '/index.html', '/js/core/go.js', '/css/base.css', '/art/mika.webp']) { const r = await get(p); assert.equal(r.s, 200, p); assert.match(r.d, /X-Content-Type-Options: nosniff/i); assert.match(r.d, /Content-Security-Policy: default-src 'self'/i) } assert.match((await get('/')).d, /tropa-server/)
  for (const p of ['/server/server.mjs', '/SERVER/server.mjs', '/server/data/tropa.db', '/Server./server.mjs', '/server%2Fserver.mjs', '/js/../server/server.mjs', '/js/%2e%2e/server/server.mjs', '/..%2f..%2fREADME.md', '/..%5c..%5cREADME.md', '/../../../docs/04-server.md', '/js/..\\server\\server.mjs', '/server/server.mjs::$DATA', '/SERVER~1/server.mjs', '/tools/i18n.mjs', '/art/raw/mika.png', '/art/RAW/mika.png', '/review/player.md', '/.git/config', '/server/.gitignore', '/js/', '/js', '/README.md', '/index.html%00.js', '/%', '//server/server.mjs', '/C:/Windows/win.ini', '/start.cmd']) assert.equal((await get(p)).s, 404, p)
})

test('гость становится аккаунтом: партии и прогресс с ним', async () => {
  const { a, b, id, A } = await both(); await line({ A, B: player(b, id) }, 'cc gg'); assert.equal((await A.do('resign')).game.result.winner, 'W'); let h = await a.get('/api/history'); assert.equal(h.items.length, 1); assert.equal(h.items[0].kind, 'guest'); assert.equal(h.items[0].won, false); assert.equal(h.items[0].who, 'Борис')
  const open = (await a.post('/api/games', { n: 13, komi: 6.5, color: 'random' })).game.id, rec = { komi: 0.5, me: 'B', setup: { b: [], w: [] }, log: [['B', 'cc'], ['W', 'gg'], ['B', null]] }
  const r = await a.post('/api/auth/register', { login: nick('anna'), password: secret(), name: 'Анна', state: { games: [{ id: 'botgame001', kind: 'bot', foe: 'mika', won: true, sum: 'Вы 45, Мика 36', n: 9, at: Date.now() - 1000, rec }, { kind: 'bot', n: 9, sum: 'без записи' }] } }); assert.equal(r.s, 200); assert.ok(!a.jar.tropa_g)
  h = await a.get('/api/history'); assert.deepEqual(h.items.map(x => x.kind).sort(), ['bot', 'guest']); assert.deepEqual(h.kinds, { bot: 1, guest: 1 }); assert.ok((await a.get(`/api/games/${open}`)).game.mine); assert.equal((await b.get('/api/history')).items[0].kind, 'friend', 'для соперника это теперь человек с аккаунтом')
  const g = await new Man().get('/api/games/botgame001'); assert.equal(g.record.rec.log.length, 3); assert.equal(g.record.mine, false); assert.equal(g.record.foe, 'mika'); assert.deepEqual(g.record.pos, { b: 'cc', w: 'gg' }); assert.ok(!JSON.stringify(g).includes('"owner"'))
  assert.equal((await a.post('/api/history', { kind: 'ogs', who: 'x', won: true, n: 19, url: 'javascript:alert(1)', rec })).s, 200); h = await a.get('/api/history?kind=ogs'); assert.equal(h.items.length, 1); assert.equal(h.items[0].url, undefined)
  const sum = { t: '{foe} сдаётся', v: { foe: 'kata', junk: { a: 1 } } }, ogs = { id: 'ogs-77', kind: 'ogs', who: 'kata', won: true, n: 9, sum, url: 'https://online-go.com/game/77', rec: { ...rec, black: { name: 'я', rank: 12.5 }, white: { name: '<b>kata</b>', rank: '3 дан' } } }; assert.equal((await a.post('/api/history', ogs)).id, 'ogs-77'); await a.post('/api/history', ogs); h = await a.get('/api/history?kind=ogs'); assert.equal(h.items.length, 2, 'повтор не создаёт вторую запись'); assert.deepEqual(h.items[0].sum, { t: '{foe} сдаётся', v: { foe: 'kata', junk: '' } }); assert.equal((await b.get('/api/games/ogs-77')).record.rec.black.rank, 12.5)
})

test('состояние: номер, расхождение', async () => {
  const m = new Man(), login = nick('ivan'), p = secret(); const r = await m.post('/api/auth/register', { login, password: p, state: { done: {} } }); const put = (state, rev) => m.ask('PUT', '/api/state', { state, rev }); assert.equal((await put({ done: { a: 1 } }, r.rev)).rev, 2)
  const c = await put({ done: { b: 1 } }, 1); assert.equal(c.s, 409); assert.equal(c.rev, 2); assert.deepEqual(c.state.done, { a: 1 }); assert.equal((await put([], 2)).error, 'json'); assert.equal((await new Man().ask('PUT', '/api/state', { state: {}, rev: 0 })).error, 'auth')
})

test('партия целиком: взятие, ко, пасы, мёртвые камни, счёт, третий смотрит', async () => {
  const g = await both(), third = new Man(), eye = await third.watch(g.id), ea = await g.a.watch(g.id), eb = await g.b.watch(g.id); await eye.until(x => x.watching === 1 && x.players.B.on && x.players.W.on); assert.equal(eye.seen.at(-1).you, null)
  assert.equal((await g.B.do('move', { p: 'ee' })).error, 'turn'); assert.equal((await third.post(`/api/games/${g.id}/do`, { type: 'move', k: 0, p: 'ee' })).error, 'seat'); assert.equal((await third.post(`/api/games/${g.id}/join`, {})).error, 'taken'); assert.equal((await g.A.do('move', { p: 'zz' })).error, 'point'); assert.equal((await g.A.do('move', { p: 'ej' })).error, 'point')
  await line(g, 'dd ed ce fe df ef gg de'); // белые вошли в de и поставят ко
  assert.equal((await g.A.do('move', { p: 'dd' })).why, 'busy'); assert.equal((await g.a.post(`/api/games/${g.id}/do`, { type: 'move', k: 2, p: 'aa' })).error, 'stale')
  let x = await g.A.do('move', { p: 'ee' }); assert.equal(x.s, 200); assert.equal(R.finalStones(9, null, x.game.moves.map(m => [m.c, m.p])).w.match(/../g).includes('de'), false, 'чёрные сняли de')
  x = await g.B.do('move', { p: 'de' }); assert.equal(x.error, 'illegal'); assert.equal(x.why, 'ko'); await g.B.do('move', { p: 'hh' }); await g.A.do('move', { p: 'hg' }); assert.equal((await g.B.do('move', { p: 'de' })).s, 200, 'после ходов в другом месте ко можно взять')
  await ea.until(y => y.moves.length === 12); await eb.until(y => y.moves.length === 12); await g.A.do('pass'); x = await g.B.do('pass'); assert.equal(x.game.phase, 'score')
  const y = x.game; assert.equal((await g.A.do('move', { p: 'aa' })).error, 'phase'); x = await g.A.do('resume'); assert.equal(x.game.phase, 'play'); assert.equal(x.game.turn, 'B'); await g.A.do('pass'); x = await g.B.do('pass'); assert.equal(x.game.phase, 'score', 'после «играть дальше» снова нужны два паса')
  const dead = x.game.dead.includes('hh'), z = await g.B.do('dead', { p: 'hh' }); assert.equal(z.game.dead.includes('hh'), !dead); assert.equal((await g.A.do('agree', { marks: x.game.marks })).error, 'stale', 'согласие с прежними отметками не считается'); await g.A.do('agree'); x = await g.B.do('dead', { p: 'hh' }); assert.deepEqual(x.game.agreed, { B: false, W: false }, 'правка сбрасывает согласие')
  if (!x.game.dead.includes('hh')) x = await g.A.do('dead', { p: 'hh' }); await g.A.do('agree'); x = await g.B.do('agree'); const { result } = x.game; assert.equal(x.game.phase, 'end'); assert.equal(result.by, 'score'); assert.equal(result.count.W.komi, 6.5); assert.equal(result.diff, Math.abs(result.count.B.all - result.count.W.all)); assert.equal(result.winner, result.count.B.all > result.count.W.all ? 'B' : 'W'); assert.ok(y)
  await eye.until(e => e.phase === 'end'); assert.equal((await g.A.do('say', { t: 'Спасибо за партию' })).s, 200); await eb.until(e => e.talk.length === 1); assert.equal(eye.seen.at(-1).talk.length, 0, 'разговор видят только игроки')
  x = await g.A.do('again'); const next = x.game.next; assert.ok(next); assert.equal((await third.post(`/api/games/${next}/join`, {})).error, 'taken'); assert.equal((await g.B.do('again')).game.next, next); const j = await g.b.post(`/api/games/${next}/join`, {}); assert.equal(j.you, 'B', 'цвета поменялись')
  eb.stop(); await ea.until(e => !e.players.W.on, 9000); ea.stop(); eye.stop()
})

test('возврат хода, отмена, фора', async () => {
  const g = await both({ handicap: 3, komi: 0.5 }); assert.deepEqual(g.game.setup.b.length, 3); assert.equal(g.game.turn, 'W'); assert.equal((await g.A.do('undo')).error, 'undo_none'); await g.B.do('move', { p: 'ee' }); await g.A.do('move', { p: 'ef' }); await g.B.do('move', { p: 'ed' })
  let x = await g.A.do('undo'); assert.deepEqual(x.game.undo, { by: 'B', to: 1 }); assert.equal((await g.A.do('undo-yes')).error, 'undo_none', 'сам себе не разрешаешь'); x = await g.B.do('undo-no'); assert.equal(x.game.undo, null); assert.equal((await g.A.do('undo')).error, 'undo_refused'); await g.A.do('move', { p: 'fe' }); await g.A.do('undo'); x = await g.B.do('undo-yes'); assert.equal(x.game.moves.length, 3); assert.equal(x.game.turn, 'B'); assert.equal((await g.A.do('cancel')).error, 'late'); assert.equal((await g.A.do('resign')).game.result.by, 'resign')
  const c = await both(); assert.equal((await c.A.do('resign')).error, 'early'); assert.equal((await c.A.do('cancel')).game.result.by, 'cancel'); assert.equal((await c.a.get('/api/history')).items.length, 0, 'отменённой партии в истории нет')
  const w = new Man(), { game } = await w.post('/api/games', { n: 19, komi: 6.5, color: 'random', clock: '10+5' }); assert.equal(game.you, null); assert.ok(game.mine); assert.equal((await w.post(`/api/games/${game.id}/join`, {})).error, undefined); assert.equal((await w.get(`/api/games/${game.id}`)).game.phase, 'wait', 'сам к себе не сядешь'); assert.equal((await w.get('/api/games')).items.length, 1); assert.equal((await w.post(`/api/games/${game.id}/do`, { type: 'cancel' })).game.phase, 'end')
})

test('часы', () => {
  const s = R.create({ id: 't', n: 9, komi: 6.5, handicap: 0, color: 'B', clock: '10+5', host: { who: 'g1' }, now: 0 }); R.start(s, { who: 'g2' }, 1000); const mv = (c, p, now) => R.act(s, c, { type: p ? 'move' : 'pass', p, k: s.moves.length }, now)
  mv('B', 'cc', 60e3); assert.equal(s.run, null, 'первый ход бесплатный'); mv('W', 'gg', 120e3); assert.equal(s.run, 'B'); mv('B', 'cg', 130e3); assert.equal(s.left.B, 600e3 - 10e3 + 5e3); assert.equal(s.run, 'W'); mv('W', null, 150e3); assert.equal(s.left.W, 585e3); assert.equal(R.checkClock(s, 150e3 + 595e3 + 400), false, 'дорогу прощаем')
  mv('B', null, 160e3); assert.equal(s.phase, 'score'); assert.equal(s.run, null); R.act(s, 'W', { type: 'resume', k: s.moves.length }, 900e3); assert.equal(s.run, 'W'); assert.equal(s.left.W, 585e3, 'пока считают, время не идёт'); assert.equal(R.checkClock(s, 900e3 + 586e3), true); assert.deepEqual(s.result, { winner: 'B', by: 'time' }); assert.throws(() => mv('W', 'aa', 1e7), { code: 'phase' })
})

test('замечание со снимком и admin', async () => {
  const m = new Man(), png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', ctx = { size: [1920, 1080], lang: 'ru' }
  assert.equal((await m.post('/api/feedback', { text: ' ' })).error, 'empty'); for (const shot of ['data:image/svg+xml;base64,PHN2Zz4=', 'data:image/png;base64,PHN2Zz48L3N2Zz48L3N2Zz48L3N2Zz4=', 'https://evil.example/a.png']) assert.equal((await m.post('/api/feedback', { text: 'Плохой снимок', shot })).error, 'shot_bad'); assert.equal((await m.post('/api/feedback', { text: 'Большой', shot: 'data:image/png;base64,' + 'A'.repeat(11.5e6) })).error, 'shot_big')
  const r = await m.post('/api/feedback', { text: 'Кнопка | уехала\n<b>вниз</b>', shot: png, page: '#play', ctx }); assert.equal(r.no, 1); assert.equal((await m.post('/api/feedback', { text: 'Без снимка' })).no, 2); const dir = join(DATA, 'feedback'), f = readdirSync(dir); assert.ok(f.some(x => /^1-\d{4}-\d\d-\d\d\.json$/.test(x)) && f.some(x => /^1-.*\.png$/.test(x))); const list = readFileSync(join(dir, 'INDEX.md'), 'utf8'); assert.match(list, /Кнопка \\\| уехала \\<b\\>вниз/)
  const admin = (...a) => execFileSync(process.execPath, [at('admin.mjs'), ...a, '--data', DATA], { encoding: 'utf8' }); assert.match(admin('feedback', 'list'), /2\. .*\n\s+Без снимка/); admin('feedback', 'done', '1', 'Вернули', 'на место'); const own = await m.get('/api/feedback'); assert.deepEqual(own.items.map(x => [x.no, x.done, x.reply, x.shot]), [[2, false, '', false], [1, true, 'Вернули на место', true]]); assert.equal((await new Man().get('/api/feedback')).items.length, 0); assert.match(readFileSync(join(dir, 'INDEX.md'), 'utf8'), /Открытых: 1, сделано: 1/)
  const login = nick('sveta'), p = secret(); await m.post('/api/auth/register', { login, password: p }); assert.equal((await m.get('/api/feedback')).items.length, 2, 'замечания гостя перешли в аккаунт'); const made = /: (\S+)\s*$/m.exec(admin('password', login))[1]; assert.equal((await m.get('/api/me')).me, null); assert.equal((await m.post('/api/auth/login', { login, password: made })).s, 200); assert.match(admin('users'), new RegExp(login)); admin('backup'); assert.ok(existsSync(join(DATA, 'backup')))
})

test('перезапуск: партия и вход на месте', async () => {
  const g = await both({ clock: '10+5' }); await line(g, 'cc gg cg'); await halt(); await boot(); const x = (await g.a.get(`/api/games/${g.id}`)).game; assert.equal(x.moves.length, 3); assert.equal(x.you, 'B'); assert.equal(x.clock.run, 'W'); assert.equal((await g.B.do('move', { p: 'gc' })).s, 200)
})
