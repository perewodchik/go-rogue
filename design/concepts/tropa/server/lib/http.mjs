// Всё про запросы: тело, cookie, ограничения частоты, заголовки безопасности, статические файлы.
import { createHash } from 'node:crypto'
import { realpathSync, readFileSync, statSync } from 'node:fs'
import { extname, join, relative, sep } from 'node:path'
import { gzipSync } from 'node:zlib'
import { Fault } from './rules.mjs'

export const HEADERS = {
  'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'SAMEORIGIN', 'Referrer-Policy': 'same-origin', 'Cross-Origin-Opener-Policy': 'same-origin', 'Cross-Origin-Resource-Policy': 'same-origin', 'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Content-Security-Policy': ["default-src 'self'", "script-src 'self'", "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com", "font-src 'self' data: https://fonts.gstatic.com", "img-src 'self' data: blob:", "media-src 'self' data: blob:", // шрифты и data: в connect-src нужны снимку страницы для замечания
    "connect-src 'self' data: blob: https://online-go.com wss://online-go.com https://fonts.googleapis.com https://fonts.gstatic.com", "worker-src 'self' blob:", "object-src 'none'", "base-uri 'none'", "form-action 'self'", "frame-ancestors 'self'"].join('; '),
}

export const TEXT = { // код → по-русски; экран переводит по коду
  origin: 'Запрос пришёл с другого сайта.', big: 'Слишком большой запрос.', json: 'Не удалось разобрать запрос.', type: 'Такого действия нет.', none: 'Не найдено.', server: 'Ошибка на сервере.', slow: 'Слишком часто. Подождите немного.', auth: 'Нужно войти в аккаунт.',
  login_form: 'Логин: от 3 до 20 знаков, буквы одного алфавита, цифры, _ и -.', login_taken: 'Такой логин уже занят.', login_bad: 'Логин или пароль не подходят.', password_short: 'Пароль короче 8 знаков.', password_long: 'Пароль длиннее 200 знаков.', password_weak: 'Такой пароль подбирают первым.', password_bad: 'Пароль не подходит.',
  point: 'Такого пункта на доске нет.', turn: 'Сейчас не ваш ход.', stale: 'На доске уже другое.', illegal: 'Сюда ходить нельзя.', phase: 'Сейчас этого сделать нельзя.', time: 'Время вышло.', seat: 'Вы не играете в этой партии.', taken: 'Место уже занято.', undo_wait: 'Просьба уже отправлена.', undo_refused: 'Соперник не согласился вернуть ход.', undo_none: 'Возвращать нечего.', early: 'Партия только началась: её можно отменить.', late: 'Партию уже нельзя отменить.', many_games: 'Слишком много незаконченных партий.', terms: 'Такие условия не подходят.',
  empty: 'Напишите хотя бы пару слов.', shot_bad: 'Снимок не похож на картинку.', shot_big: 'Снимок больше 8 МБ.', full: 'Место для замечаний закончилось.', conflict: 'На сервере есть изменения новее.',
}

const CTRL = /[\u0000-\u001f\u007f-\u009f\u200b\u200e\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g // управляющие и невидимые знаки, развороты строки
export const clean = (s, max) => [...String(s ?? '').normalize('NFC').replace(CTRL, ' ').replace(/\s+/g, ' ').trim()].slice(0, max).join('')
export const cleanText = (s, max) => String(s ?? '').replace(/\r\n?/g, '\n').split('\n').map(l => l.replace(CTRL, ' ')).join('\n').trim().slice(0, max)

export function cookies(req) {
  const r = {}; for (const part of (req.headers.cookie || '').split(';')) { const i = part.indexOf('='); if (i > 0) r[part.slice(0, i).trim()] ??= part.slice(i + 1).trim() } return r
}
export function setCookie(res, name, value, { secure, days }) {
  const c = `${name}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${Math.round(days * 86400)}${secure ? '; Secure' : ''}`, was = res.getHeader('Set-Cookie') || []
  res.setHeader('Set-Cookie', [...was.filter(x => !x.startsWith(name + '=')), c])
}

export function send(res, code, body) {
  if (res.headersSent) return res.end()
  const s = Buffer.from(JSON.stringify(body)); res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': s.length, 'Cache-Control': 'no-store' }); res.end(s)
}

export async function readJson(req, max) {
  if (!/^application\/json\b/i.test(req.headers['content-type'] || '')) throw new Fault('json', 415)
  if (+req.headers['content-length'] > max) throw new Fault('big', 413)
  const parts = []; let n = 0; for await (const c of req) { n += c.length; if (n > max) throw new Fault('big', 413); parts.push(c) }
  let x; try { x = JSON.parse(Buffer.concat(parts).toString('utf8') || '{}') } catch { throw new Fault('json') }
  if (!x || typeof x !== 'object' || Array.isArray(x)) throw new Fault('json'); return x
}

// ---- частота: не больше max раз за окно ----
export function limiter() {
  const m = new Map(); setInterval(() => { const t = Date.now(); for (const [k, v] of m) if (v.till < t) m.delete(k) }, 60e3).unref()
  return (key, max, sec) => { const t = Date.now(); let v = m.get(key); if (!v || v.till < t) m.set(key, v = { n: 0, till: t + sec * 1e3 }); if (++v.n > max) throw new Fault('slow', 429, { wait: Math.ceil((v.till - t) / 1e3) }) }
}

// ---- статические файлы ----
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wasm': 'application/wasm' }
const CLOSED = [/^server(\/|$)/, /^tools(\/|$)/, /^review(\/|$)/, /^art\/raw(\/|$)/, /^node_modules(\/|$)/]

export function files(root) {
  const base = realpathSync.native(root), packed = new Map()
  const find = path => { // путь из адреса → настоящий файл внутри папки или null
    let p; try { p = decodeURIComponent(path) } catch { return null }
    if (/[\\:%~\u0000-\u001f<>"|?*]/.test(p) || !p.startsWith('/')) return null
    if (p === '/') p = '/index.html'
    const parts = p.slice(1).split('/'); if (parts.some(x => !x || x.startsWith('.') || /[. ]$/.test(x))) return null
    let real; try { real = realpathSync.native(join(base, ...parts)) } catch { return null }
    const rel = relative(base, real).split(sep).join('/'); if (!rel || rel.startsWith('..') || /^[a-z]:/i.test(rel) || rel.split('/').some(x => x.startsWith('.'))) return null
    if (CLOSED.some(r => r.test(rel.toLowerCase())) || !TYPES[extname(rel).toLowerCase()]) return null // настоящее имя, поэтому SERVER и ссылки не помогут
    const st = statSync(real); return st.isFile() ? { real, rel, st } : null
  }
  return (req, res, path) => {
    const f = find(path); if (!f) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' }); return res.end('Не найдено') }
    const type = TYPES[extname(f.rel).toLowerCase()], text = /^text|json|svg/.test(type), zip = text && f.st.size > 900 && /\bgzip\b/.test(req.headers['accept-encoding'] || ''), tag = `"${f.st.size.toString(36)}-${Math.round(f.st.mtimeMs).toString(36)}${zip ? 'z' : ''}"`
    const head = { 'Content-Type': type, 'Cache-Control': 'no-cache', ETag: tag, ...(text && { Vary: 'Accept-Encoding' }) }
    if (req.headers['if-none-match'] === tag) { res.writeHead(304, head); return res.end() }
    let body = packed.get(f.rel + zip); if (body?.tag !== tag) { let b = readFileSync(f.real); if (f.rel === 'index.html') b = Buffer.from(b.toString('utf8').replace('</head>', '<meta name="tropa-server" content="1">\n</head>')); body = { tag, b: zip ? gzipSync(b) : b }; if (text) packed.set(f.rel + zip, body) } // по этой метке страница узнаёт, что за ней свой сервер
    res.writeHead(200, { ...head, 'Content-Length': body.b.length, ...(zip && { 'Content-Encoding': 'gzip' }) }); res.end(req.method === 'HEAD' ? undefined : body.b)
  }
}

export const sha = s => createHash('sha256').update(s).digest('hex')
