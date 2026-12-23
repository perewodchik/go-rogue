// Тело запроса, cookie и ответы JSON.
import type { IncomingMessage, ServerResponse } from 'node:http'
import type { ErrorBody } from '@tropa/protocol'
import { Fault, need } from '../fault.ts'
import { ERROR_TEXTS } from './error-texts.ts'

/** Присланное снаружи: имена полей известны, а значения могут быть какими угодно. */
export type Untrusted<T> = { [Field in T extends T ? keyof T : never]?: unknown }

export async function readJson(req: IncomingMessage, max: number): Promise<object> {
  need(/^application\/json\b/i.test(req.headers['content-type'] ?? ''), 'json', 415)
  need(!(Number(req.headers['content-length']) > max), 'big', 413)
  const parts: Buffer[] = []
  let size = 0
  for await (const part of req as AsyncIterable<Buffer>) {
    size += part.length
    need(size <= max, 'big', 413)
    parts.push(part)
  }
  let body: unknown
  try {
    body = JSON.parse(Buffer.concat(parts).toString('utf8') || '{}')
  } catch {
    throw new Fault('json')
  }
  need(body && typeof body === 'object' && !Array.isArray(body), 'json')
  return body
}

export function readCookies(req: IncomingMessage): Record<string, string> {
  const cookies: Record<string, string> = {}
  for (const part of (req.headers.cookie ?? '').split(';')) {
    const at = part.indexOf('=')
    if (at > 0) cookies[part.slice(0, at).trim()] ??= part.slice(at + 1).trim()
  }
  return cookies
}

export interface CookieOptions {
  secure: boolean
  /** 0 стирает cookie. */
  days: number
}
export function setCookie(res: ServerResponse, name: string, value: string, { secure, days }: CookieOptions) {
  const age = Math.round(days * 86400)
  const cookie = `${name}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}${secure ? '; Secure' : ''}`
  const others = ((res.getHeader('Set-Cookie') ?? []) as string[]).filter(
    (one) => !one.startsWith(`${name}=`),
  )
  res.setHeader('Set-Cookie', [...others, cookie])
}

export function sendJson(res: ServerResponse, status: number, body: object): void {
  if (res.headersSent) {
    res.end()
    return
  }
  const bytes = Buffer.from(JSON.stringify(body))
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': bytes.length,
    'Cache-Control': 'no-store',
  })
  res.end(bytes)
}

export function sendError(res: ServerResponse, error: unknown, where: string): void {
  if (res.headersSent) {
    res.destroy()
    return
  }
  if (!(error instanceof Fault)) {
    console.error(new Date().toISOString(), where, error)
    sendJson(res, 500, { error: 'server', text: ERROR_TEXTS.server } satisfies ErrorBody)
    return
  }
  const { code, status, more } = error
  // Тело могли не дочитать: дальше по этому соединению говорить нельзя.
  if (code === 'big' || status === 415) res.setHeader('Connection', 'close')
  if (more?.['wait']) res.setHeader('Retry-After', String(more['wait']))
  sendJson(res, status, { error: code, text: ERROR_TEXTS[code], ...more } satisfies ErrorBody)
}
