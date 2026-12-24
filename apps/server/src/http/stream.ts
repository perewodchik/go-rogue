// Живой поток: сервер сам шлёт браузеру события, пока страница открыта.
import type { ServerResponse } from 'node:http'
import { need } from '../fault.ts'
import type { Request } from './request.ts'

const HEARTBEAT = 20e3
/** Кто не читает поток, того отключаем. */
const MAX_UNREAD = 1 << 20
const MAX_STREAMS = 60

/** onClose: страницу закрыли или связь пропала. */
export function openStream(res: ServerResponse, onClose: () => void): void {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Accel-Buffering': 'no',
  })
  res.write('retry: 1500\n\n')
  const beat = setInterval(() => res.write(': \n\n'), HEARTBEAT).unref()
  res.on('close', () => {
    clearInterval(beat)
    onClose()
  })
}
export function tell(res: ServerResponse, data: object): void {
  if (res.writableEnded) return
  if (res.writableLength > MAX_UNREAD) res.destroy()
  else res.write(`data: ${JSON.stringify(data)}\n\n`)
}

/** Сколько потоков открыто с одного адреса. */
export function streamCounter() {
  const open = new Map<string, number>()
  return ({ ip, res }: Pick<Request, 'ip' | 'res'>) => {
    const count = open.get(ip) ?? 0
    need(count < MAX_STREAMS, 'slow', 429)
    open.set(ip, count + 1)
    res.on('close', () => {
      const left = (open.get(ip) ?? 1) - 1
      if (left > 0) open.set(ip, left)
      else open.delete(ip)
    })
  }
}
