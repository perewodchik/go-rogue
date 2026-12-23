// Партии по ссылке: хранение, поток событий, часы, кто сейчас за доской, история.
import { randomInt } from 'node:crypto'
import { clean } from './http.mjs'
import { CLOCKS, Fault, SIZES, act, canUndo, checkClock, create, finalStones, finish, foe, maxHandicap, point, start, timeLeft, turn, wake } from './rules.mjs'

// Итог словами: строка или ключ с подстановками { t, v }, как в T.later. Переводит экран.
const phrase = (x, max) => { if (typeof x === 'string') return clean(x, max); if (!x || typeof x !== 'object' || typeof x.t !== 'string') return ''; const v = {}; for (const [k, y] of Object.entries(x.v && typeof x.v === 'object' ? x.v : {}).slice(0, 8)) if (/^[a-z]{1,12}$/i.test(k)) v[k] = typeof y === 'number' && Number.isFinite(y) ? y : clean(typeof y === 'string' ? y : '', 60); return { t: clean(x.t, max), v } }
const person = p => (typeof p === 'string' ? { name: clean(p, 40) } : p && typeof p === 'object' ? { name: phrase(p.name, 40), ...(p.rank != null && { rank: typeof p.rank === 'number' ? p.rank : phrase(p.rank, 20) }) } : null)

const LETTERS = 'abcdefghjkmnpqrstuvwxyz23456789', newId = () => Array.from({ length: 10 }, () => LETTERS[randomInt(LETTERS.length)]).join('')
export const goodId = id => typeof id === 'string' && /^[a-z0-9-]{4,32}$/.test(id) // свои номера из 10 знаков; у записей бывают ogs-123 и sgf-…
const AWAY = 5000 // столько ждём, прежде чем сказать «вышел»: страница могла просто перезагрузиться
const isUser = who => who?.[0] === 'u'

export function games(store) {
  let views = Date.now() * 100 // номер снимка растёт всегда: опоздавший ответ не затрёт на экране более новый
  const live = new Map(), rooms = new Map(), timers = new Map() // партии в памяти, кто их смотрит, часы
  const room = id => { let r = rooms.get(id); if (!r) rooms.set(id, r = { eyes: new Set(), on: { B: false, W: false }, gone: {} }); return r }

  const save = s => store.run('INSERT INTO games (id, phase, b, w, host, invited, at, data) VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (id) DO UPDATE SET phase = excluded.phase, b = excluded.b, w = excluded.w, host = excluded.host, invited = excluded.invited, at = excluded.at, data = excluded.data', s.id, s.phase, s.seats.B?.who ?? null, s.seats.W?.who ?? null, s.host.who, s.reserved, Date.now(), JSON.stringify(s))
  const load = id => { if (!goodId(id)) return null; let s = live.get(id); if (s) return s; const r = store.one('SELECT data FROM games WHERE id = ?', id); if (!r) return null; s = JSON.parse(r.data); if (s.phase !== 'end' || rooms.has(id)) live.set(id, s); return s }
  const find = id => { const s = load(id); if (!s) throw new Fault('none', 404); return s }

  const sideOf = (s, keys) => (s.seats.B && keys.includes(s.seats.B.who) ? 'B' : s.seats.W && keys.includes(s.seats.W.who) ? 'W' : null)
  const isHost = (s, keys) => keys.includes(s.host.who)
  const face = (p, on) => p && { name: p.name, face: p.face, kind: p.who === 'x' ? 'gone' : isUser(p.who) ? 'user' : 'guest', on }

  function view(s, keys) {
    const r = rooms.get(s.id), side = sideOf(s, keys), host = isHost(s, keys), watching = r ? new Set([...r.eyes].filter(e => !e.side && !e.host).map(e => e.key)).size : 0
    return {
      v: ++views, id: s.id, n: s.n, komi: s.komi, handicap: s.handicap, color: s.color, setup: s.setup, moves: s.moves.map(([c, p]) => ({ c, p })), phase: s.phase, turn: turn(s), players: { B: face(s.seats.B, !!r?.on.B), W: face(s.seats.W, !!r?.on.W) }, host: face(s.host, !!r && [...r.eyes].some(e => e.host)),
      dead: s.dead, marks: s.marks, agreed: s.agreed, undo: s.undo && { by: s.undo.by, to: s.undo.to }, canUndo: !!side && canUndo(s, side), clock: s.left && { kind: s.clock, inc: CLOCKS[s.clock].inc, B: s.left.B, W: s.left.W, run: s.run, since: s.since, now: Date.now() },
      result: s.result, talk: side ? s.talk : [], next: s.next, watching, started: s.started, ended: s.ended, you: side, mine: host, free: s.phase === 'wait' && !host && (!s.reserved || keys.includes(s.reserved)), again: s.phase === 'wait' && !!s.reserved,
    }
  }
  const tell = s => { const r = rooms.get(s.id); if (!r) return; for (const e of r.eyes) { e.side = sideOf(s, e.keys); e.host = isHost(s, e.keys); if (e.res.writableLength > 1 << 20) { e.res.destroy(); continue } e.res.write(`data: ${JSON.stringify(view(s, e.keys))}\n\n`) } }

  // ---- часы ----
  const arm = s => { clearTimeout(timers.get(s.id)); timers.delete(s.id); if (s.phase !== 'play' || !s.run) return; timers.set(s.id, setTimeout(() => { if (checkClock(s, Date.now())) commit(s); else arm(s) }, Math.max(20, timeLeft(s, Date.now()) + 30)).unref()) }

  // ---- история: по записи каждому, кто играл ----
  const remember = s => { if (s.result.by === 'cancel') return
    for (const c of ['B', 'W']) { const me = s.seats[c], other = s.seats[foe(c)]; if (me.who === 'x') continue
      store.run('INSERT OR IGNORE INTO history (id, owner, kind, at, data) VALUES (?, ?, ?, ?, ?)', s.id, me.who, isUser(other.who) ? 'friend' : 'guest', s.ended, JSON.stringify({ who: other.name, face: other.face, won: s.result.winner ? s.result.winner === c : null, result: s.result, n: s.n, me: c, len: s.moves.length, pos: finalStones(s.n, s.setup, s.moves) })) } }
  const commit = s => { store.tx(() => { save(s); if (s.phase === 'end') remember(s) }); arm(s); tell(s); if (s.phase === 'end' && !rooms.has(s.id)) live.delete(s.id) }

  // ---- кто за доской ----
  const presence = s => { const r = rooms.get(s.id); if (!r) return false; let news = false
    for (const c of ['B', 'W']) { const here = [...r.eyes].some(e => e.side === c); if (here) { clearTimeout(r.gone[c]); r.gone[c] = 0; if (!r.on[c]) { r.on[c] = true; news = true } } else if (r.on[c] && !r.gone[c]) r.gone[c] = setTimeout(() => { r.gone[c] = 0; r.on[c] = false; const x = load(s.id); if (x) tell(x); tidy(s.id) }, AWAY).unref() }
    return news }
  const tidy = id => { const r = rooms.get(id); if (r && !r.eyes.size && !r.gone.B && !r.gone.W) { rooms.delete(id); if (live.get(id)?.phase === 'end') live.delete(id) } }

  const seatOf = (who, name, face) => ({ who, name, face })
  const busy = who => store.one("SELECT count(*) AS k FROM games WHERE phase <> 'end' AND (b = ? OR w = ? OR host = ?)", who, who, who).k
  const open = opts => { let id; do id = newId(); while (load(id)); const s = create({ ...opts, id, now: Date.now() }); live.set(id, s); save(s); return s }

  return {
    find, view, newId,
    make(seat, { n, komi, handicap = 0, color = '?', clock = 'none' }) {
      const c = { black: 'B', white: 'W', random: '?' }[color] || color; if (!SIZES.includes(n) || typeof komi !== 'number' || !Number.isInteger(komi * 2) || Math.abs(komi) > 60 || !Number.isInteger(handicap) || handicap < 0 || handicap > maxHandicap(n) || !['B', 'W', '?'].includes(c) || typeof clock !== 'string' || !Object.hasOwn(CLOCKS, clock)) throw new Fault('terms')
      if (busy(seat.who) >= 20) throw new Fault('many_games', 409); return open({ n, komi, handicap, color: c, clock, host: seat })
    },
    join(s, keys, seat) {
      if (sideOf(s, keys) || isHost(s, keys)) return s; if (s.phase !== 'wait') throw new Fault('taken', 409, { game: view(s, keys) }); if (s.reserved && !keys.includes(s.reserved)) throw new Fault('taken', 409, { game: view(s, keys) })
      start(s, seat, Date.now()); commit(s); const r = rooms.get(s.id); if (r) { presence(s); tell(s) } return s
    },
    act(s, keys, m) {
      const side = sideOf(s, keys), now = Date.now()
      if (m.type === 'cancel' && s.phase === 'wait') { if (!isHost(s, keys)) throw new Fault('seat', 403); finish(s, { winner: null, by: 'cancel' }, now); commit(s); const p = s.prev && load(s.prev); if (p?.next === s.id) { p.next = null; save(p); tell(p) } return s }
      if (!side) throw new Fault('seat', 403)
      if (m.type === 'say') {
        const t = clean(m.t, 140); if (!t) throw new Fault('empty'); const mine = s.talk.filter(x => x.c === side && now - x.at < 15e3); if (mine.length >= 6 || (mine.length && now - mine.at(-1).at < 500)) throw new Fault('slow', 429, { wait: 3 })
        s.talk.push({ c: side, t, at: now, k: s.moves.length }); if (s.talk.length > 200) s.talk.shift(); save(s); tell(s); return s
      }
      if (m.type === 'again') {
        if (s.phase !== 'end') throw new Fault('phase', 409); const was = s.next && load(s.next); if (was && was.result?.by !== 'cancel') return s
        const me = s.seats[side], other = s.seats[foe(side)]; if (other.who === 'x') throw new Fault('phase', 409); if (busy(me.who) >= 20) throw new Fault('many_games', 409)
        s.next = open({ n: s.n, komi: s.komi, handicap: s.handicap, color: s.handicap ? side : foe(side), clock: s.clock, host: me, reserved: other.who, prev: s.id }).id; save(s); tell(s); return s
      }
      try { act(s, side, m, now) } catch (e) { if (s.phase === 'end' && e.code === 'time') commit(s); if (e instanceof Fault) e.more = { ...e.more, game: view(s, keys) }; throw e }
      commit(s); return s
    },
    // Поток: каждое событие это партия целиком, поэтому после обрыва догонять нечего.
    watch(s, keys, key, res) {
      const r = room(s.id); if (r.eyes.size >= 200) throw new Fault('slow', 429); live.set(s.id, s)
      res.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no' }); res.write('retry: 1500\n\n')
      const e = { res, keys, key, side: sideOf(s, keys), host: isHost(s, keys) }; r.eyes.add(e); presence(s); tell(s)
      const beat = setInterval(() => res.write(': \n\n'), 20e3).unref()
      res.on('close', () => { clearInterval(beat); r.eyes.delete(e); const x = live.get(s.id); if (!x) return; if (e.side) presence(x); else tell(x); tidy(s.id) })
    },
    mine: keys => { const l = keys.map(() => '?').join(','); return store.all(`SELECT data FROM games WHERE phase <> 'end' AND (b IN (${l}) OR w IN (${l}) OR host IN (${l}) OR (invited IN (${l}) AND phase = 'wait')) ORDER BY at DESC LIMIT 30`, ...keys, ...keys, ...keys, ...keys).map(r => JSON.parse(r.data)).map(s => { const g = view(live.get(s.id) || s, keys); return { id: g.id, n: g.n, komi: g.komi, handicap: g.handicap, color: g.color, clock: s.clock, phase: g.phase, you: g.you, mine: g.mine, again: g.again, turn: g.turn, len: g.moves.length, players: g.players, host: g.host } }) },

    // ---- гость завёл аккаунт: его места и записи переходят к нему ----
    adopt(from, user) { const to = 'u' + user.id
      for (const r of store.all('SELECT id FROM games WHERE b = ? OR w = ? OR host = ? OR invited = ?', from, from, from, from)) { const s = load(r.id); for (const p of [s.host, s.seats.B, s.seats.W]) if (p?.who === from) Object.assign(p, { who: to, name: user.name, face: user.face }); if (s.reserved === from) s.reserved = to; save(s); const room = rooms.get(s.id); if (room) { for (const e of room.eyes) if (e.keys.includes(from)) e.keys = [...e.keys, to]; tell(s) }
        store.run("UPDATE history SET kind = 'friend' WHERE id = ? AND kind = 'guest' AND owner <> ?", s.id, from) }
      store.run('UPDATE OR IGNORE history SET owner = ? WHERE owner = ?', to, from) },
    rename(user) { const who = 'u' + user.id; for (const r of store.all("SELECT id FROM games WHERE phase <> 'end' AND (b = ? OR w = ? OR host = ?)", who, who, who)) { const s = load(r.id); for (const p of [s.host, s.seats.B, s.seats.W]) if (p?.who === who) { p.name = user.name; p.face = user.face } save(s); tell(s) } },
    // Аккаунт удалён: у соперников партии остаются, но уже без имени.
    forget(who) { const now = Date.now()
      for (const r of store.all('SELECT id FROM games WHERE b = ? OR w = ? OR host = ?', who, who, who)) { const s = load(r.id); if (s.phase !== 'end') { const c = sideOf(s, [who]); finish(s, s.phase === 'wait' || s.moves.length < 2 || !c ? { winner: null, by: 'cancel' } : { winner: foe(c), by: 'resign' }, now); remember(s) } for (const p of [s.host, s.seats.B, s.seats.W]) if (p?.who === who) Object.assign(p, { who: 'x', name: '', face: 'hero-a' }); s.talk = s.talk.filter(x => s.seats[x.c].who !== 'x'); save(s); arm(s); tell(s)
        for (const h of store.all('SELECT n, data FROM history WHERE id = ? AND owner <> ?', s.id, who)) store.run('UPDATE history SET data = ? WHERE n = ?', JSON.stringify({ ...JSON.parse(h.data), who: '', face: null, gone: true }), h.n) }
      store.run('DELETE FROM history WHERE owner = ?', who) },

    // ---- история ----
    history(owners, { kind, before, limit = 30 }) { const l = owners.map(() => '?').join(','), k = ['bot', 'friend', 'guest', 'ogs', 'sgf'].includes(kind) ? kind : null, rows = store.all(`SELECT id, kind, at, data, rec IS NOT NULL AS r FROM history WHERE owner IN (${l}) AND at < ? AND (? IS NULL OR kind = ?) ORDER BY at DESC, n DESC LIMIT ?`, ...owners, before || 9e15, k, k, limit + 1); return { items: rows.slice(0, limit).map(r => ({ id: r.id, kind: r.kind, at: r.at, ...JSON.parse(r.data), rec: !!r.r || r.kind === 'friend' || r.kind === 'guest' })), more: rows.length > limit } },
    kinds: owners => Object.fromEntries(store.all(`SELECT kind, count(*) AS k FROM history WHERE owner IN (${owners.map(() => '?').join(',')}) GROUP BY kind`, ...owners).map(r => [r.kind, r.k])),
    note(owner, g) { // партия с персонажем, с OGS или из файла: запись присылает браузер
      const x = goodRecord(g); if (!x) throw new Fault('terms'); const id = goodId(g.id) ? g.id : newId(); if (store.one('SELECT 1 FROM history WHERE owner = ? AND id = ?', owner, id) || store.one('SELECT 1 FROM games WHERE id = ?', id)) return id
      if (store.one('SELECT count(*) AS k FROM history WHERE owner = ?', owner).k >= 20000) throw new Fault('many_games', 409)
      store.run('INSERT INTO history (id, owner, kind, at, data, rec) VALUES (?, ?, ?, ?, ?, ?)', id, owner, x.kind, x.at, JSON.stringify(x.data), x.rec && JSON.stringify(x.rec)); return id
    },
    record(id, own) { const r = goodId(id) && store.one('SELECT owner, id, kind, at, data, rec FROM history WHERE id = ? AND rec IS NOT NULL ORDER BY owner <> ?, n LIMIT 1', id, own || ''); // одну партию OGS могут хранить оба игрока: своя запись важнее
      if (!r) return null; const u = isUser(r.owner) && store.one('SELECT name, face FROM users WHERE id = ?', +r.owner.slice(1)); return { id: r.id, kind: r.kind, at: r.at, ...JSON.parse(r.data), rec: JSON.parse(r.rec), by: u || null, owner: r.owner } },

    boot() { const now = Date.now(); store.run("DELETE FROM games WHERE phase = 'wait' AND at < ?", now - 14 * 864e5); store.run("DELETE FROM games WHERE phase = 'end' AND data LIKE '%\"by\":\"cancel\"%' AND at < ?", now - 14 * 864e5); for (const r of store.all("SELECT id FROM games WHERE phase = 'play'")) { const s = load(r.id); wake(s, now); arm(s) } },
    stop() { for (const t of timers.values()) clearTimeout(t); const now = Date.now(); for (const s of live.values()) if (s.run) { s.left[s.run] = Math.max(1000, s.left[s.run] - (now - s.since)); s.since = now; save(s) } for (const r of rooms.values()) for (const e of r.eyes) e.res.end() },
  }
}

// Запись, которую прислал браузер. Берём только то, что понимаем: чужие поля в базу и на экран не попадают.
export function goodRecord(g) {
  const kind = ['bot', 'ogs', 'sgf'].includes(g.kind) ? g.kind : null, n = +g.n; if (!kind || !Number.isInteger(n) || n < 2 || n > 19) return null
  const now = Date.now(), at = Number.isFinite(+g.at) && +g.at > 1.5e12 && +g.at < now + 864e5 ? Math.round(+g.at) : now, pts = l => (Array.isArray(l) ? l.slice(0, 361).filter(p => point(p, n)) : []); let rec = null
  if (g.rec && Array.isArray(g.rec.log)) { const log = g.rec.log.slice(0, 1200).map(m => (typeof m === 'string' ? [m[0], m.slice(1) || null] : Array.isArray(m) ? [m[0], m[1] ?? null] : m && [m.c, m.p ?? null])); if (log.every(m => m && (m[0] === 'B' || m[0] === 'W') && (m[1] === null || point(m[1], n)))) rec = { komi: Number.isFinite(+g.rec.komi) && Math.abs(g.rec.komi) < 400 ? +g.rec.komi : null, me: g.rec.me === 'W' ? 'W' : g.rec.me === 'B' ? 'B' : null, setup: { b: pts(g.rec.setup?.b), w: pts(g.rec.setup?.w) }, log, ...(g.rec.black && { black: person(g.rec.black) }), ...(g.rec.white && { white: person(g.rec.white) }) } }
  let pos = null; if (rec) try { pos = finalStones(n, rec.setup, rec.log) } catch { /* без картинки */ }
  const url = typeof g.url === 'string' && /^https:\/\/online-go\.com\/[\w/.-]{1,80}$/.test(g.url) ? g.url : Number.isSafeInteger(+g.ogs) && +g.ogs > 0 ? `https://online-go.com/game/${+g.ogs}` : null
  return { kind, at, rec, data: { ...(typeof g.foe === 'string' && /^[a-z]{2,20}$/.test(g.foe) && { foe: g.foe }), who: clean(typeof g.who === 'string' ? g.who : typeof g.live === 'string' ? g.live : '', 60), won: typeof g.won === 'boolean' ? g.won : null, sum: phrase(g.sum, 200), n, me: rec?.me ?? (g.me === 'W' ? 'W' : g.me === 'B' ? 'B' : null), len: rec?.log.length ?? 0, pos, ...(url && { url }) } }
}
