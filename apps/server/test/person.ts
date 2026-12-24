// Человек с браузером: помнит cookie и называет свой сайт.
import { randomBytes } from 'node:crypto'
import type { ErrorCode, GameView } from '@tropa/protocol'
import { expect } from 'vitest'
import type { TestServer } from './server.ts'

export const newPassword = (): string => randomBytes(9).toString('base64url')
export const newLogin = (start: string): string => start + randomBytes(3).toString('hex')

/** Ответ целиком. Поля зависят от запроса, поэтому проверка сама знает, что в нём ищет. */
export interface Answer {
  status: number
  error?: ErrorCode
  // Проверяем то, что пришло, а не то, что обещано.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  [field: string]: any
}
export interface Stream {
  seen: GameView[]
  until(ready: (game: GameView) => boolean, wait?: number): Promise<GameView>
  stop(): void
}

export class Person {
  readonly cookies: Record<string, string> = {}
  /** Что сервер просил запомнить в последний раз. */
  setCookies: string[] = []
  private readonly server: TestServer

  constructor(server: TestServer) {
    this.server = server
  }

  async ask(
    method: string,
    path: string,
    body?: unknown,
    head: Record<string, string> = {},
  ): Promise<Answer> {
    const { url } = this.server
    const writes = method !== 'GET'
    const response = await fetch(url + path, {
      method,
      headers: {
        Cookie: this.cookieHeader(),
        ...(writes && { Origin: url, 'Content-Type': 'application/json' }),
        ...head,
      },
      ...(writes && { body: typeof body === 'string' ? body : JSON.stringify(body ?? {}) }),
    })
    this.setCookies = response.headers.getSetCookie()
    for (const cookie of this.setCookies) this.remember(cookie)
    const answer = (await response.json().catch(() => ({}))) as object
    return { status: response.status, ...answer }
  }
  get(path: string): Promise<Answer> {
    return this.ask('GET', path)
  }
  post(path: string, body?: unknown, head?: Record<string, string>): Promise<Answer> {
    return this.ask('POST', path, body, head)
  }

  /** Поток событий партии. */
  async watch(id: string): Promise<Stream> {
    const closing = new AbortController()
    const response = await fetch(`${this.server.url}/api/games/${id}/events`, {
      signal: closing.signal,
      headers: { Cookie: this.cookieHeader() },
    })
    const seen: GameView[] = []
    void readEvents<GameView>(response, (game) => seen.push(game))
    return {
      seen,
      stop: () => closing.abort(),
      async until(ready, wait = 8000) {
        const last = () => seen.at(-1)
        await expect.poll(() => !!last() && ready(last()!), { timeout: wait, interval: 20 }).toBe(true)
        return last()!
      },
    }
  }

  /** Любой поток событий: список растёт сам. */
  async follow<T>(path: string, signal: AbortSignal): Promise<T[]> {
    const headers = { Cookie: this.cookieHeader() }
    const response = await fetch(this.server.url + path, { signal, headers })
    for (const cookie of response.headers.getSetCookie()) this.remember(cookie)
    const seen: T[] = []
    void readEvents<T>(response, (data) => seen.push(data))
    return seen
  }

  private cookieHeader(): string {
    return Object.entries(this.cookies)
      .map(([name, value]) => `${name}=${value}`)
      .join('; ')
  }
  private remember(cookie: string): void {
    const [name, value] = cookie.split(';')[0]!.split('=') as [string, string]
    if (cookie.includes('Max-Age=0')) delete this.cookies[name]
    else this.cookies[name] = value
  }
}

async function readEvents<T>(response: Response, tell: (data: T) => void): Promise<void> {
  let rest = ''
  try {
    for await (const chunk of response.body as unknown as AsyncIterable<Uint8Array>) {
      const parts = (rest + Buffer.from(chunk).toString()).split('\n\n')
      rest = parts.pop()!
      for (const part of parts) if (part.startsWith('data: ')) tell(JSON.parse(part.slice(6)) as T)
    }
  } catch {
    // Поток закрыли.
  }
}
