// Облако понарошку для vitest: копии сервера и браузер, который ходит к любой из них.
import type { GameView } from '@tropa/protocol'
import { afterEach } from 'vitest'
import { type CopyOptions, openCopy } from './cloud-copy.ts'
import type { MemoryLedger } from './memory-ledger.ts'

const cleanups: (() => void)[] = []
afterEach(() => {
  for (const clean of cleanups.splice(0)) clean()
})

/** Копия сервера со своей базой во временной папке. После проверки её закрывают. */
export async function startCopy(ledger: MemoryLedger, options?: CopyOptions): Promise<string> {
  const { url, close } = await openCopy(ledger, options)
  cleanups.push(close)
  return url
}

/** Браузер: помнит cookie и ходит к той копии, к которой попросят. */
export function newBrowser() {
  let cookie = ''
  const headers = (url: string) => ({
    'Content-Type': 'application/json',
    Origin: 'https://tropa.test',
    'X-Forwarded-Proto': 'https',
    'X-Forwarded-Host': 'tropa.test',
    ...(url && cookie && { Cookie: cookie }),
  })
  return {
    async ask<T = { game: GameView }>(url: string, body?: object): Promise<T & { status: number }> {
      const response = await fetch(url, {
        headers: headers(url),
        ...(body && { method: 'POST', body: JSON.stringify(body) }),
      })
      const set = response.headers.getSetCookie()
      if (set.length) cookie = set.map((one) => one.split(';')[0]).join('; ')
      return { ...((await response.json()) as T), status: response.status }
    },
    /** Живой поток. Возвращает последнее, что пришло. */
    async watch<T = GameView>(
      url: string,
    ): Promise<{ last(): T | undefined; close(): void; ended: Promise<void> }> {
      const control = new AbortController()
      const response = await fetch(url, { headers: headers(url), signal: control.signal })
      let last: T | undefined
      const read = async () => {
        let rest = ''
        for await (const part of response.body!.pipeThrough(new TextDecoderStream())) {
          const events = (rest + part).split('\n\n')
          rest = events.pop()!
          for (const event of events) if (event.startsWith('data: ')) last = JSON.parse(event.slice(6)) as T
        }
      }
      const setCookies = response.headers.getSetCookie()
      if (setCookies.length) cookie = setCookies.map((one) => one.split(';')[0]).join('; ')
      const ended = read().catch(() => {})
      const close = () => control.abort()
      cleanups.unshift(close)
      return { last: () => last, close, ended }
    },
  }
}
