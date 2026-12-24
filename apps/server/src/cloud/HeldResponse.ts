// Ответ, который сервер пишет как обычно, а браузер получает, когда запись сохранена.
import type { OutgoingHttpHeaders, ServerResponse } from 'node:http'
import type { Gate } from './Gate.ts'

/** Только то, чем пользуются обработчики. */
export class HeldResponse {
  headersSent = false
  writableEnded = false
  /** Это живой поток событий: после ответа он остаётся открытым. */
  isStream = false
  private readonly headers: OutgoingHttpHeaders = {}
  private readonly closing: (() => void)[] = []
  private readonly real: ServerResponse
  private readonly gate: Gate

  constructor(real: ServerResponse, gate: Gate) {
    this.real = real
    this.gate = gate
  }

  get writableLength(): number {
    return this.real.writableLength
  }
  setHeader(name: string, value: string | string[]): this {
    this.headers[name.toLowerCase()] = value
    return this
  }
  getHeader(name: string): OutgoingHttpHeaders[string] {
    return this.headers[name.toLowerCase()]
  }
  writeHead(status: number, headers: OutgoingHttpHeaders = {}): this {
    for (const [name, value] of Object.entries(headers)) this.headers[name.toLowerCase()] = value
    this.headersSent = true
    this.isStream = String(this.headers['content-type']).startsWith('text/event-stream')
    this.gate.pass(() => this.real.writeHead(status, this.headers))
    return this
  }
  write(chunk: string): boolean {
    this.gate.pass(() => void (this.real.writableEnded || this.real.write(chunk)))
    return true
  }
  end(chunk?: Uint8Array | string): this {
    this.writableEnded = true
    this.gate.pass(() => void this.real.end(chunk))
    return this
  }
  destroy(): this {
    this.gate.pass(() => void this.real.destroy())
    return this
  }
  on(_event: 'close', listener: () => void): this {
    this.closing.push(listener)
    // Страницу могли закрыть, пока ответ ждал записи: тогда «close» уже был.
    this.gate.pass(() => void (this.real.destroyed ? listener() : this.real.on('close', listener)))
    return this
  }

  /** Запрос начинают заново: этой попытки не было, и поток, который она открыла, закрыт. */
  abandon(): void {
    this.writableEnded = true
    for (const listener of this.closing) listener()
  }
}
