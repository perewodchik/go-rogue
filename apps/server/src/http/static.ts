// Статические файлы: только из одной папки и только известных видов.
import { readFileSync, realpathSync, statSync, type Stats } from 'node:fs'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { extname, join, relative, sep } from 'node:path'
import { gzipSync } from 'node:zlib'
import { PAGES, PATHS_MARK, SERVER_MARK } from '@tropa/protocol'

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.wasm': 'application/wasm',
}

/** Папки прототипа, которые не отдаём: новый сервер умеет показывать и его. */
const CLOSED = [/^server(\/|$)/, /^tools(\/|$)/, /^review(\/|$)/, /^art\/raw(\/|$)/, /^node_modules(\/|$)/]

const FORBIDDEN_CHARS = /[\\:%~\u0000-\u001f<>"|?*]/
const MARK = `<meta name="${SERVER_MARK}" content="${PATHS_MARK}">\n</head>`

interface Found {
  real: string
  rel: string
  type: string
  stats: Stats
}

/** Путь из адреса превращает в настоящий файл внутри папки. Нельзя или нет такого: null. */
function findFile(base: string, path: string): Found | null {
  let decoded: string
  try {
    decoded = decodeURIComponent(path)
  } catch {
    return null
  }
  if (FORBIDDEN_CHARS.test(decoded) || !decoded.startsWith('/')) return null
  if (decoded === '/') decoded = '/index.html'
  const parts = decoded.slice(1).split('/')
  if (parts.some((part) => !part || part.startsWith('.') || /[. ]$/.test(part))) return null
  let real: string
  try {
    real = realpathSync.native(join(base, ...parts))
  } catch {
    return null
  }
  const rel = relative(base, real).split(sep).join('/')
  const outside = !rel || rel.startsWith('..') || /^[a-z]:/i.test(rel)
  if (outside || rel.split('/').some((part) => part.startsWith('.'))) return null
  // Сверяем настоящее имя, поэтому SERVER и ссылки не помогут.
  const type = TYPES[extname(rel).toLowerCase()]
  if (!type || CLOSED.some((closed) => closed.test(rel.toLowerCase()))) return null
  const stats = statSync(real)
  return stats.isFile() ? { real, rel, type, stats } : null
}

/** Адрес вида /trail/temple: на нём ту же страницу рисует приложение. Возвращает путь от него к корню. */
function rootFrom(path: string): string | null {
  const [first, ...rest] = path.slice(1).split('/')
  const isPage = PAGES.includes(first!) && rest.every((part) => /^[\w%-]*$/.test(part))
  return isPage ? '../'.repeat(rest.length) || './' : null
}

function readBody(file: Found, root: string): Buffer {
  const body = readFileSync(file.real)
  return file.rel === 'index.html' ? Buffer.from(markPage(body.toString('utf8'), root)) : body
}
/** По метке страница узнаёт, что за ней свой сервер. Файлы свои она ищет от корня. */
export const markPage = (html: string, root: string): string =>
  html.replace('</head>', MARK).replaceAll('="./', `="${root}`)

export function staticFiles(root: string) {
  const base = realpathSync.native(root)
  const packed = new Map<string, { tag: string; body: Buffer }>()

  return (req: IncomingMessage, res: ServerResponse, path: string): void => {
    const root = rootFrom(path)
    const file = findFile(base, root ? '/index.html' : path)
    if (!file) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' })
      res.end('Не найдено')
      return
    }
    const text = /^text|json|svg/.test(file.type)
    const acceptsGzip = /\bgzip\b/.test(String(req.headers['accept-encoding'] ?? ''))
    const zip = text && file.stats.size > 900 && acceptsGzip
    const changed = Math.round(file.stats.mtimeMs).toString(36)
    const tag = `"${file.stats.size.toString(36)}-${changed}${zip ? 'z' : ''}"`
    const head = {
      'Content-Type': file.type,
      'Cache-Control': 'no-cache',
      ETag: tag,
      ...(text && { Vary: 'Accept-Encoding' }),
    }
    if (req.headers['if-none-match'] === tag) {
      res.writeHead(304, head)
      res.end()
      return
    }
    const key = `${file.rel}${zip}${root ?? ''}`
    let entry = packed.get(key)
    if (entry?.tag !== tag) {
      const body = readBody(file, root ?? './')
      entry = { tag, body: zip ? gzipSync(body) : body }
      if (text) packed.set(key, entry)
    }
    res.writeHead(200, {
      ...head,
      'Content-Length': entry.body.length,
      ...(zip && { 'Content-Encoding': 'gzip' }),
    })
    res.end(req.method === 'HEAD' ? undefined : entry.body)
  }
}
