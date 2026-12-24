// Статические файлы: только из одной папки и только известных видов.
import { readFileSync, realpathSync, statSync, type Stats } from 'node:fs'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { extname, join, relative, sep } from 'node:path'
import { gzipSync } from 'node:zlib'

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
const SERVER_MARK = '<meta name="tropa-server" content="1">\n</head>'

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

/** По этой метке страница узнаёт, что за ней свой сервер. */
function readBody(file: Found): Buffer {
  const body = readFileSync(file.real)
  if (file.rel !== 'index.html') return body
  return Buffer.from(body.toString('utf8').replace('</head>', SERVER_MARK))
}

export function staticFiles(root: string) {
  const base = realpathSync.native(root)
  const packed = new Map<string, { tag: string; body: Buffer }>()

  return (req: IncomingMessage, res: ServerResponse, path: string): void => {
    const file = findFile(base, path)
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
    const key = file.rel + zip
    let entry = packed.get(key)
    if (entry?.tag !== tag) {
      const body = readBody(file)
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
