// Аккаунты и гости. Пароль: scrypt с солью. Сессия: случайный ключ в cookie, в базе только его хеш.
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { clean, sha } from './http.mjs'
import { Fault } from './rules.mjs'

const kdf = promisify(scrypt), N = 32768, R = 8, P = 1, LEN = 32, MEM = 128 * N * R * 2
export const DAYS = 90, GUEST_DAYS = 365
const token = () => randomBytes(32).toString('base64url')
const norm = p => String(p).normalize('NFKC')

export async function hashPassword(p) { const salt = randomBytes(16), h = await kdf(norm(p), salt, LEN, { N, r: R, p: P, maxmem: MEM }); return ['scrypt', N, R, P, salt.toString('base64'), h.toString('base64')].join('$') }
export async function checkPassword(p, saved) { const [, n, r, q, salt, h] = saved.split('$'), want = Buffer.from(h, 'base64'), got = await kdf(norm(p), Buffer.from(salt, 'base64'), want.length, { N: +n, r: +r, p: +q, maxmem: 256 * n * r }); return timingSafeEqual(got, want) }
const nobody = hashPassword(token()) // чтобы ответ на незнакомый логин занимал столько же времени

const WEAK = new Set(['12345678', '123456789', '1234567890', '87654321', 'password', 'password1', 'qwertyui', 'qwerty123', 'qwertyuiop', 'йцукенгш', 'пароль12', 'пароль123', '11111111', '00000000', 'iloveyou', 'abcd1234', '1q2w3e4r'])
export function goodPassword(p, login = '') {
  if (typeof p !== 'string' || [...norm(p)].length < 8) throw new Fault('password_short'); if (p.length > 200) throw new Fault('password_long')
  const s = norm(p).toLowerCase(); if (WEAK.has(s) || s === login.toLowerCase() || new Set(s).size < 3) throw new Fault('password_weak')
}
// Буквы одного алфавита: иначе «Аnna» с русской А выглядит как чужой логин.
export function goodLogin(x) { const s = typeof x === 'string' ? x.normalize('NFKC').trim() : ''; if (!/^(?:[a-z0-9_-]{3,20}|[а-яё0-9_-]{3,20}|[\p{Script=Han}0-9_-]{3,20})$/iu.test(s)) throw new Fault('login_form'); return s }
const keyOf = login => login.toLowerCase().replaceAll('ё', 'е')
export const goodFace = f => (/^hero-[a-z]$/.test(f) ? f : 'hero-a'), goodLang = l => (['ru', 'en', 'zh'].includes(l) ? l : 'ru')

export function accounts(store) {
  const fails = new Map(); setInterval(() => { const t = Date.now(); for (const [k, v] of fails) if (v.till < t && v.at < t - 36e5) fails.delete(k) }, 60e3).unref()
  // Пять ошибок подряд: пауза 30 секунд, дальше вдвое длиннее, до часа. Попытку считаем до проверки, чтобы пачка запросов сразу не прошла.
  const guard = keys => { const t = Date.now(), left = Math.max(...keys.map(([k]) => (fails.get(k)?.till || 0) - t)); if (left > 0) throw new Fault('slow', 429, { wait: Math.ceil(left / 1e3) }); for (const [k, max] of keys) { const v = fails.get(k) || { n: 0, till: 0 }; v.n++; v.at = t; if (v.n >= max) v.till = t + Math.min(3600e3, 30e3 * 2 ** (v.n - max)); fails.set(k, v) } }
  const forgive = keys => keys.forEach(([k]) => { if (!k.startsWith('i:')) return fails.delete(k); const v = fails.get(k); if (v) { v.n--; v.till = 0 } }) // по адресу счёт не обнуляем: иначе его сбрасывали бы входом в свой аккаунт
  const doors = (login, ip) => [[`l:${keyOf(login)}|${ip}`, 5], [`i:${ip}`, 25], [`a:${keyOf(login)}`, 60]]

  const show = u => ({ login: u.login, name: u.name, face: u.face, lang: u.lang, since: u.created })
  const enter = user => { const t = token(), now = Date.now(); store.run('INSERT INTO sessions (hash, user, created, seen) VALUES (?, ?, ?, ?)', sha(t), user, now, now); return t }

  return {
    show, byId: id => store.one('SELECT * FROM users WHERE id = ?', id), byLogin: l => store.one('SELECT * FROM users WHERE key = ?', keyOf(String(l).normalize('NFKC').trim())),
    session(t) { // ключ из cookie → человек
      if (!t || t.length > 100) return null; const h = sha(t), s = store.one('SELECT user, seen FROM sessions WHERE hash = ?', h), now = Date.now(); if (!s) return null
      if (now - s.seen > DAYS * 864e5) { store.run('DELETE FROM sessions WHERE hash = ?', h); return null }
      const fresh = now - s.seen > 864e5; if (fresh) store.run('UPDATE sessions SET seen = ? WHERE hash = ?', now, h); return { user: store.one('SELECT * FROM users WHERE id = ?', s.user), hash: h, fresh }
    },
    guest(t) { if (!t || t.length > 100) return null; const g = store.one('SELECT * FROM guests WHERE hash = ?', sha(t)), now = Date.now(); if (g && now - g.seen > 864e5) store.run('UPDATE guests SET seen = ? WHERE id = ?', now, g.id); return g || null },
    newGuest(name, face) { const t = token(), now = Date.now(), r = store.run('INSERT INTO guests (hash, name, face, created, seen) VALUES (?, ?, ?, ?, ?)', sha(t), name, face, now, now); return { token: t, guest: store.one('SELECT * FROM guests WHERE id = ?', r.lastInsertRowid) } },
    nameGuest(id, name, face) { store.run('UPDATE guests SET name = ?, face = ? WHERE id = ?', name, face, id) },

    async register({ login, password, name, face, lang }) {
      const l = goodLogin(login); goodPassword(password, l); if (this.byLogin(l)) throw new Fault('login_taken', 409)
      const pass = await hashPassword(password), now = Date.now(); let id
      try { id = Number(store.run('INSERT INTO users (login, key, name, face, lang, pass, created) VALUES (?, ?, ?, ?, ?, ?, ?)', l, keyOf(l), clean(name, 24) || l, goodFace(face), goodLang(lang), pass, now).lastInsertRowid) } catch (e) { if (/UNIQUE/.test(e.message)) throw new Fault('login_taken', 409); throw e }
      return { user: this.byId(id), token: enter(id) }
    },
    async login({ login, password }, ip) {
      const l = typeof login === 'string' ? login.slice(0, 60) : '', p = typeof password === 'string' ? password.slice(0, 400) : '', d = doors(l, ip); guard(d)
      const u = this.byLogin(l), ok = await checkPassword(p, u?.pass || await nobody); if (!u || !ok) throw new Fault('login_bad', 401); forgive(d); return { user: u, token: enter(u.id) }
    },
    async confirm(u, password, ip) { const d = doors(u.login, ip); guard(d); if (!await checkPassword(typeof password === 'string' ? password.slice(0, 400) : '', u.pass)) throw new Fault('password_bad', 403); forgive(d) },
    async setPassword(u, password) { goodPassword(password, u.login); const pass = await hashPassword(password); store.tx(() => { store.run('UPDATE users SET pass = ? WHERE id = ?', pass, u.id); store.run('DELETE FROM sessions WHERE user = ?', u.id) }) },
    enter, leave: (hash, all, user) => { if (all) store.run('DELETE FROM sessions WHERE user = ?', user); else store.run('DELETE FROM sessions WHERE hash = ?', hash) },
    edit(u, { name, face, lang }) { store.run('UPDATE users SET name = ?, face = ?, lang = ? WHERE id = ?', name === undefined ? u.name : clean(name, 24) || u.login, face === undefined ? u.face : goodFace(face), lang === undefined ? u.lang : goodLang(lang), u.id); return this.byId(u.id) },
    saveState(id, state) { const now = Date.now(); store.run('UPDATE users SET state = ?, rev = rev + 1, state_at = ? WHERE id = ?', JSON.stringify(state), now, id); return store.one('SELECT rev FROM users WHERE id = ?', id).rev },
    remove(id) { store.run('DELETE FROM users WHERE id = ?', id) },
    sweep() { const now = Date.now(); store.run('DELETE FROM sessions WHERE seen < ?', now - DAYS * 864e5); store.run("DELETE FROM guests WHERE seen < ? AND NOT EXISTS (SELECT 1 FROM history WHERE owner = 'g' || guests.id) AND NOT EXISTS (SELECT 1 FROM games WHERE 'g' || guests.id IN (b, w, host))", now - GUEST_DAYS * 864e5) },
  }
}
