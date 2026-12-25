// Сайт OGS понарошку: вход паролем и запросы от имени вошедшего. К настоящему проверки не ходят.
import { createServer, type IncomingMessage, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'

export const OGS_LOGIN = { name: 'anya', password: 'ogs-secret-77' }
export const OGS_SESSION = 'sessionid-abcdef123456'
export const OGS_USER = { id: 77, username: 'anya', ranking: 21.4 }
const FIRST_CSRF = 'csrf-first-0001'

interface Heard {
  what: string
  headers: IncomingMessage['headers']
  body: string
}
type Reply = [status: number, body: object, cookies?: string[]]

export class FakeOgsSite {
  readonly heard: Heard[] = []
  /** Ответ на вход, если не обычный. */
  special: { status: number; body: string } | null = null
  /** Вход на OGS ещё действует. */
  isKept = true
  private readonly server: Server
  private readonly more: (path: string) => object | null

  private constructor(more: (path: string) => object | null) {
    this.more = more
    this.server = createServer((req, res) => {
      const parts: Buffer[] = []
      req.on('data', (part: Buffer) => parts.push(part))
      req.on('end', () => {
        const body = Buffer.concat(parts).toString()
        this.heard.push({ what: `${req.method} ${req.url}`, headers: req.headers, body })
        const own = req.url === '/api/v0/login' ? this.special : null
        const [status, json, cookies = []] = own ? ([own.status, {}] as Reply) : this.answer(req, body)
        res.writeHead(status, { 'Content-Type': 'application/json', 'Set-Cookie': cookies })
        res.end(own?.body ?? JSON.stringify(json))
      })
    })
  }
  /** more: что ответить вошедшему на остальные запросы. */
  static async open(more: (path: string) => object | null = () => null): Promise<FakeOgsSite> {
    const site = new FakeOgsSite(more)
    await new Promise<void>((ready) => site.server.listen(0, '127.0.0.1', ready))
    return site
  }
  get address(): string {
    return `http://127.0.0.1:${(this.server.address() as AddressInfo).port}`
  }
  close(): void {
    this.server.closeAllConnections()
    this.server.close()
  }

  private answer({ headers, url = '' }: IncomingMessage, body: string): Reply {
    const isIn = this.isKept && !!headers.cookie?.includes(`sessionid=${OGS_SESSION}`)
    if (url === '/api/v0/login') {
      const { username, password } = JSON.parse(body) as Record<string, string>
      if (headers['x-csrftoken'] !== FIRST_CSRF) return [403, { detail: 'CSRF Failed' }]
      if (username !== OGS_LOGIN.name || password !== OGS_LOGIN.password)
        return [401, { error: 'Invalid username or password' }]
      const cookies = [`sessionid=${OGS_SESSION}; HttpOnly; Path=/`, 'csrftoken=csrf-second-0002; Path=/']
      return [200, { user: OGS_USER, user_jwt: 'jwt-1', csrf_token: 'x' }, cookies]
    }
    if (url === '/api/v1/ui/config')
      return isIn
        ? [200, { user: OGS_USER, user_jwt: 'jwt-1', paypal_server: 'x' }]
        : [200, { user: { anonymous: true } }, [`csrftoken=${FIRST_CSRF}`, 'sessionid=anonymous-session-1']]
    return isIn ? [200, this.more(url.split('?')[0]!) ?? { ok: url }] : [401, { detail: 'no' }]
  }
}
