// Один запрос от начала до конца: свой ли это сайт, API это или файл, что ответить на ошибку.
import type { IncomingMessage, ServerResponse } from 'node:http'
import type { Settings } from '../settings.ts'
import { SECURITY_HEADERS } from './headers.ts'
import { sendError } from './messages.ts'
import { addressOf, originOf } from './origin.ts'
import type { Request } from './request.ts'
import { staticFiles } from './static.ts'

type Api = (request: Request, path: string) => Promise<void>

export function createListener(
  settings: Settings,
  api: Api,
): (req: IncomingMessage, res: ServerResponse) => Promise<void> {
  const serveFile = staticFiles(settings.site)

  async function answer(req: IncomingMessage, res: ServerResponse): Promise<void> {
    const origin = originOf(req, settings)
    if (!origin) {
      res.writeHead(421, { 'Content-Type': 'text/plain; charset=utf-8' })
      res.end('Этот сервер так не называется')
      return
    }
    if (origin.secure) res.setHeader('Strict-Transport-Security', 'max-age=15552000')
    const address = req.url ?? '/'
    const url = new URL(
      address.startsWith('/') ? `http://x${address.replace(/^\/{2,}/, '/')}` : 'http://x/404',
    )
    if (url.pathname === '/api' || url.pathname.startsWith('/api/')) {
      const ip = addressOf(req, settings)
      const request = { req, res, query: url.searchParams, site: origin.url, secure: origin.secure, ip }
      return api(request, url.pathname)
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405, { Allow: 'GET, HEAD' })
      res.end()
      return
    }
    // Путь для файлов берём как прислали: URL сам сворачивает «..».
    const path = address.split(/[?#]/)[0]!
    if (path === '/favicon.ico') {
      // Значка пока нет, а ошибка в консоли ни к чему.
      res.writeHead(204, { 'Cache-Control': 'max-age=86400' })
      res.end()
      return
    }
    serveFile(req, res, path)
  }

  /** Готово, когда обработчик ответил или открыл поток. */
  return (req, res) => {
    for (const [name, value] of Object.entries(SECURITY_HEADERS)) res.setHeader(name, value)
    return answer(req, res).catch((error: unknown) => {
      sendError(res, error, `${req.method} ${(req.url ?? '').split('?')[0]}`)
    })
  }
}
