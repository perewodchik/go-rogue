// Сервер «Тропы»: отдаёт приложение, хранит аккаунты, ведёт партии по ссылке, принимает замечания.
// node server/server.mjs [порт] [--lan] [--open] [--proxy] [--data папка]
//   --lan    открыть для вашей сети (Wi-Fi); без этого сервер виден только этому компьютеру
//   --open   открыть страницу в браузере
//   --proxy  сервер стоит за Caddy или nginx: верить заголовкам X-Forwarded-For и X-Forwarded-Proto
//   --data   где хранить базу и замечания, по умолчанию server/data
import { spawn } from 'node:child_process'
import { createServer } from 'node:http'
import { hostname, networkInterfaces } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { DAYS, GUEST_DAYS, accounts, goodFace } from './lib/accounts.mjs'
import { feedback } from './lib/feedback.mjs'
import { games } from './lib/games.mjs'
import { HEADERS, TEXT, clean, cookies, files, limiter, readJson, send, setCookie } from './lib/http.mjs'
import { Fault } from './lib/rules.mjs'
import { openStore } from './lib/store.mjs'

const here = dirname(fileURLToPath(import.meta.url)), argv = process.argv.slice(2), flag = f => argv.includes(f), after = f => { const i = argv.indexOf(f); return i < 0 ? undefined : argv[i + 1] }
const PORT = +(argv.find((a, i) => /^\d+$/.test(a) && argv[i - 1] !== '--data') || process.env.PORT || 8137), LAN = flag('--lan'), PROXY = flag('--proxy'), DATA = resolve(after('--data') || join(here, 'data'))

const store = openStore(DATA), acc = accounts(store), play = games(store), notes = feedback(DATA), limit = limiter(), serve = files(resolve(here, '..')), streams = new Map()
acc.sweep(); play.boot(); if (!notes.has()) notes.list()
setInterval(() => { try { acc.sweep() } catch (e) { console.error(e) } }, 6 * 3600e3).unref()

// ---- откуда пришёл запрос ----
const local = h => /^(localhost|127\.0\.0\.1|\[::1\]|[\w-]+\.localhost)$/i.test(h)
const addresses = () => Object.values(networkInterfaces()).flat().filter(a => a && a.family === 'IPv4' && !a.internal && !a.address.startsWith('169.254.')).map(a => a.address).sort((a, b) => (b.startsWith('192.168.') ? 1 : 0) - (a.startsWith('192.168.') ? 1 : 0))
function origin(req) { // адрес сайта, каким его видит браузер
  const secure = PROXY ? String(req.headers['x-forwarded-proto'] || '').split(',').at(-1).trim() === 'https' : !!req.socket.encrypted, host = String((PROXY && req.headers['x-forwarded-host']) || req.headers.host || '').toLowerCase(), name = host.replace(/:\d+$/, '')
  // Без прокси отвечаем только своим именам: иначе чужой сайт мог бы направить своё имя на этот компьютер.
  if (!PROXY && !local(name) && !(LAN && (/^\d+\.\d+\.\d+\.\d+$/.test(name) || name === hostname().toLowerCase() || name === `${hostname().toLowerCase()}.local`))) return null
  return { secure, url: `${secure ? 'https' : 'http'}://${host}` }
}
function address(req) { let a = req.socket.remoteAddress || ''; if (PROXY) a = String(req.headers['x-forwarded-for'] || '').split(',').at(-1).trim() || a; a = a.replace(/^::ffff:/, ''); return a.includes(':') ? a.split(':').slice(0, 4).join(':') : a }

// ---- кто пришёл ----
function who(req) {
  const c = cookies(req), s = acc.session(c.tropa_s), g = acc.guest(c.tropa_g)
  return { user: s?.user || null, session: s, guest: g, keys: [...(s ? ['u' + s.user.id] : []), ...(g ? ['g' + g.id] : [])], owner: s ? 'u' + s.user.id : g ? 'g' + g.id : null, token: c.tropa_s }
}
const stay = (x, token) => setCookie(x.res, 'tropa_s', token, { secure: x.secure, days: DAYS }), part = (x, name) => setCookie(x.res, name, '', { secure: x.secure, days: 0 })
function asPlayer(x, body) { // место за доской: аккаунт или гость. Гостя заводим, только когда он что-то делает
  if (x.me.user) return { who: 'u' + x.me.user.id, name: x.me.user.name, face: x.me.user.face }
  const name = clean(body.name, 24), face = goodFace(body.face); let g = x.me.guest
  if (!g) { limit('guest:' + x.ip, 60, 3600); const n = acc.newGuest(name, face); g = n.guest; setCookie(x.res, 'tropa_g', n.token, { secure: x.secure, days: GUEST_DAYS }); x.me.keys.push('g' + g.id); x.me.owner = 'g' + g.id; x.me.guest = g } else if (name && (name !== g.name || face !== g.face)) { acc.nameGuest(g.id, name, face); g = { ...g, name, face } }
  return { who: 'g' + g.id, name: g.name, face: g.face }
}
const member = x => { if (!x.me.user) throw new Fault('auth', 401); return x.me.user }
const stateOf = u => ({ state: u.state ? JSON.parse(u.state) : null, rev: u.rev, at: u.state_at })
const keep = (user, state) => { const rev = acc.saveState(user, state); for (const g of (Array.isArray(state.games) ? state.games.slice(0, 200) : [])) if (g && typeof g === 'object' && g.rec) try { play.note('u' + user, g) } catch (e) { if (!(e instanceof Fault)) throw e } return rev } // партии из браузера сразу попадают в историю
const goodState = s => { if (!s || typeof s !== 'object' || Array.isArray(s)) throw new Fault('json'); return s }
function move(x, user) { // гость стал человеком с аккаунтом: партии и замечания переходят к нему
  const g = x.me.guest; if (!g) return; const from = 'g' + g.id; store.tx(() => play.adopt(from, user)); notes.adopt(from, { key: 'u' + user.id, name: user.name, login: user.login }); part(x, 'tropa_g')
}

const KB = 1024, MB = 1024 * KB
const routes = {
  'GET /api/me': x => { const { user, guest, session } = x.me; if (session?.fresh) stay(x, x.me.token); return { me: user && acc.show(user), guest: guest && { name: guest.name, face: guest.face }, ...(user ? stateOf(user) : { state: null, rev: 0 }) } },
  'GET /api/info': x => ({ app: 'tropa', v: 1, lan: LAN, port: PORT, urls: LAN && !PROXY ? addresses().map(a => `http://${a}:${PORT}/`) : [] }),

  'POST /api/auth/register': async x => {
    const b = await x.body(3 * MB); limit('reg:' + x.ip, 12, 3600); const { user, token } = await acc.register(b); let rev = 0
    move(x, user); if (b.state) rev = store.tx(() => keep(user.id, goodState(b.state))); stay(x, token); return { me: acc.show(user), rev }
  },
  'POST /api/auth/login': async x => { const { user, token } = await acc.login(await x.body(8 * KB), x.ip); if (x.me.session) acc.leave(x.me.session.hash); stay(x, token); return { me: acc.show(user), ...stateOf(user) } },
  'POST /api/auth/logout': async x => { const b = await x.body(KB); if (x.me.session) acc.leave(x.me.session.hash, !!b.all, x.me.user.id); part(x, 'tropa_s'); return {} },
  'POST /api/auth/password': async x => { const u = member(x), b = await x.body(8 * KB); await acc.confirm(u, b.old, x.ip); await acc.setPassword(u, b.new); stay(x, acc.enter(u.id)); return {} }, // остальные устройства выходят
  'POST /api/auth/delete': async x => { const u = member(x), b = await x.body(8 * KB); await acc.confirm(u, b.password, x.ip); store.tx(() => { play.forget('u' + u.id); acc.remove(u.id) }); notes.forget('u' + u.id); part(x, 'tropa_s'); return {} },
  'POST /api/auth/claim': async x => { const u = member(x); await x.body(KB); move(x, u); return {} }, // забрать партии, сыгранные здесь гостем

  'PATCH /api/me': async x => { const u = member(x), v = acc.edit(u, await x.body(4 * KB)); if (v.name !== u.name || v.face !== u.face) play.rename(v); return { me: acc.show(v) } },
  'PUT /api/state': async x => {
    const u = member(x); limit('state:' + u.id, 90, 60); const b = await x.body(3 * MB); goodState(b.state)
    return store.tx(() => { const now = acc.byId(u.id); if (!now) throw new Fault('auth', 401); if (b.rev !== now.rev) throw new Fault('conflict', 409, stateOf(now)); return { rev: keep(u.id, b.state) } })
  },
  'GET /api/export': x => { const u = x.me.user, own = x.me.owner; if (!own) throw new Fault('auth', 401); limit('export:' + own, 10, 600); const l = []; let before; for (;;) { const p = play.history([own], { before, limit: 200 }); l.push(...p.items.map(i => { const r = i.kind === 'friend' || i.kind === 'guest' ? null : play.record(i.id, own); return r?.rec && r.owner === own ? { ...i, rec: r.rec } : i })); if (!p.more || l.length >= 20000) break; before = p.items.at(-1).at } return { account: u && acc.show(u), progress: u ? stateOf(u).state : null, games: l, notes: notes.mine([own]) } },

  'GET /api/games': x => ({ items: x.me.keys.length ? play.mine(x.me.keys) : [] }),
  'POST /api/games': async x => { const b = await x.body(4 * KB); limit('make:' + x.ip, 40, 600); const s = play.make(asPlayer(x, b), b), game = play.view(s, x.me.keys); return { game, you: game.you } },
  'GET /api/history': x => { const own = x.me.owner; if (!own) return { items: [], more: false, kinds: {} }; const q = x.url.searchParams; return { ...play.history([own], { kind: q.get('kind'), before: +q.get('before') || 0 }), kinds: play.kinds([own]) } },
  'POST /api/history': async x => { const u = member(x), b = await x.body(256 * KB); limit('note:' + u.id, 120, 3600); return { id: play.note('u' + u.id, b) } },

  'GET /api/feedback': x => ({ items: x.me.keys.length ? notes.mine(x.me.keys) : [] }),
  'POST /api/feedback': async x => { limit('say:' + x.ip, 12, 600); limit('sayday:' + x.ip, 80, 86400); const b = await x.body(12 * MB), p = asPlayer(x, { name: x.me.guest?.name || b.name || '', face: x.me.guest?.face || b.face }); return { no: notes.add(b, { key: p.who, name: p.name, ...(x.me.user && { login: x.me.user.login }) }) } },
}
const gameRoutes = {
  'GET ': (x, id) => { const k = x.me.keys; try { const game = play.view(play.find(id), k); return { game, you: game.you } } catch (e) { if (e.code !== 'none') throw e } const r = play.record(id, x.me.owner); if (!r) throw new Fault('none', 404); const { owner, ...record } = r; return { game: null, you: null, record: { ...record, mine: k.includes(owner) } } }, // партия по ссылке или запись из чьей-то истории
  'POST /join': async (x, id) => { const b = await x.body(4 * KB); limit('join:' + x.ip, 60, 600); const s = play.find(id); if (s.phase !== 'wait') throw new Fault('taken', 409, { game: play.view(s, x.me.keys) }); const seat = asPlayer(x, b), game = play.view(play.join(s, x.me.keys, seat), x.me.keys); return { game, you: game.you } },
  'POST /do': async (x, id) => { const b = await x.body(4 * KB); limit('do:' + (x.me.owner || x.ip), 240, 60); return { game: play.view(play.act(play.find(id), x.me.keys, b), x.me.keys) } },
  'GET /events': (x, id) => {
    const s = play.find(id), n = streams.get(x.ip) || 0; if (n >= 60) throw new Fault('slow', 429); streams.set(x.ip, n + 1); x.res.on('close', () => { const k = streams.get(x.ip) - 1; if (k > 0) streams.set(x.ip, k); else streams.delete(x.ip) })
    x.req.socket.setTimeout(0); play.watch(s, x.me.keys, x.me.owner || x.ip, x.res); return null
  },
}

async function api(x, path) {
  const { req, res } = x
  if (req.method !== 'GET') { // изменить что-то может только страница этого же сайта
    if (req.headers.origin !== x.site) throw new Fault('origin', 403); const s = req.headers['sec-fetch-site']; if (s && s !== 'same-origin') throw new Fault('origin', 403)
  }
  limit('all:' + x.ip, 1200, 60); x.me = who(req)
  const g = /^\/api\/games\/([a-z0-9-]{4,32})(\/[a-z]+)?$/.exec(path), f = g ? gameRoutes[`${req.method} ${g[2] || ''}`] : routes[`${req.method} ${path}`]; if (!f) throw new Fault('none', 404)
  const r = await f(x, g?.[1]); if (r) send(res, 200, r)
}

const server = createServer(async (req, res) => {
  for (const [k, v] of Object.entries(HEADERS)) res.setHeader(k, v)
  try {
    const o = origin(req); if (!o) { res.writeHead(421, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('Этот сервер так не называется') }
    if (o.secure) res.setHeader('Strict-Transport-Security', 'max-age=15552000')
    const url = new URL(req.url.startsWith('/') ? 'http://x' + req.url.replace(/^\/{2,}/, '/') : 'http://x/404'), raw = req.url.split(/[?#]/)[0] // путь для файлов берём как прислали: URL сам сворачивает «..»
    if (url.pathname === '/api' || url.pathname.startsWith('/api/')) return await api({ req, res, url, site: o.url, secure: o.secure, ip: address(req), body: max => readJson(req, max) }, url.pathname)
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405, { Allow: 'GET, HEAD' }); return res.end() }
    if (raw === '/favicon.ico') { res.writeHead(204, { 'Cache-Control': 'max-age=86400' }); return res.end() } // значка пока нет, а ошибка в консоли ни к чему
    serve(req, res, raw)
  } catch (e) {
    if (res.headersSent) return res.destroy()
    if (e instanceof Fault) { const big = e.code === 'big' || e.status === 415; if (big) res.setHeader('Connection', 'close'); if (e.more?.wait) res.setHeader('Retry-After', e.more.wait); return send(res, e.status, { error: e.code, text: TEXT[e.code] || TEXT.server, ...e.more }) }
    console.error(new Date().toISOString(), req.method, req.url.split('?')[0], e); send(res, 500, { error: 'server', text: TEXT.server })
  }
})
server.headersTimeout = 15e3; server.requestTimeout = 90e3; server.keepAliveTimeout = 20e3; server.maxHeadersCount = 60

const home = `http://localhost:${PORT}/`, show = () => { if (!flag('--open')) return; const [cmd, args] = process.platform === 'win32' ? ['cmd', ['/c', 'start', '', home]] : process.platform === 'darwin' ? ['open', [home]] : ['xdg-open', [home]]; spawn(cmd, args, { stdio: 'ignore', detached: true }).on('error', () => { }).unref() }
server.on('error', async e => {
  if (e.code !== 'EADDRINUSE') throw e
  const ours = await fetch(`http://127.0.0.1:${PORT}/api/info`).then(r => r.json()).then(j => j.app === 'tropa').catch(() => false)
  if (ours) { console.log(`«Тропа» уже запущена: ${home}`); show(); process.exitCode = 0 } else { console.error(`Порт ${PORT} занят другой программой. Укажите другой: node server/server.mjs 8200`); process.exitCode = 1 }
  store.close()
})
server.listen(PORT, LAN ? '0.0.0.0' : '127.0.0.1', () => {
  console.log(`Тропа го: ${home}`)
  if (LAN) { const a = addresses(); console.log(a.length ? `Для друга в вашей сети:\n${a.map(x => `  http://${x}:${PORT}/`).join('\n')}` : 'Сеть не найдена: подключитесь к Wi-Fi.') } else console.log('Виден только на этом компьютере. Чтобы играть с другом в одной сети Wi-Fi, запустите start-lan.cmd или добавьте --lan.')
  console.log(`Данные: ${DATA}\nОстановить: Ctrl+C`); show()
})

const stop = () => { play.stop(); server.close(() => { store.close(); process.exit(0) }); server.closeAllConnections(); setTimeout(() => process.exit(0), 1500).unref() }
process.on('SIGINT', stop); process.on('SIGTERM', stop); process.on('message', m => { if (m === 'stop') stop() }) // stop по каналу: для проверок на Windows
