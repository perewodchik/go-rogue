// Одно соединение с сервером Fox. Закрывается само, когда прерван signal.
import { connect, type Socket } from 'node:net'
import { type Frame, FrameReader, packFrame } from './frames.ts'

export interface Address {
  host: string
  port: number
}
interface Waiting {
  hear(frame: Frame): boolean
  fail(error: Error): void
}

const CONNECT = 10e3

export class Link {
  /** Кадры, которых никто не ждал. */
  onFrame: (frame: Frame) => void = () => {}
  onClose: () => void = () => {}
  private readonly socket: Socket
  private readonly reader = new FrameReader()
  private readonly waiting = new Set<Waiting>()

  private constructor(socket: Socket) {
    this.socket = socket
    socket.on('data', (chunk) => this.read(chunk))
    socket.on('error', () => {})
    socket.on('close', () => {
      for (const { fail } of [...this.waiting]) fail(new Error('Fox закрыл соединение'))
      this.onClose()
    })
  }

  static open({ host, port }: Address, signal: AbortSignal): Promise<Link> {
    return new Promise((ready, fail) => {
      signal.throwIfAborted()
      const socket = connect({ host, port, noDelay: true, keepAlive: true })
      const drop = () => socket.destroy()
      signal.addEventListener('abort', drop, { once: true })
      socket.on('close', () => signal.removeEventListener('abort', drop))
      socket.setTimeout(CONNECT, drop)
      const refuse = () => fail(new Error('Fox не отвечает'))
      socket.once('error', refuse).once('close', refuse)
      socket.once('connect', () => {
        socket.setTimeout(0)
        ready(new Link(socket))
      })
    })
  }

  send(type: number, body: Buffer): void {
    if (!this.socket.destroyed) this.socket.write(packFrame({ type, body }))
  }
  close(): void {
    this.socket.destroy()
  }

  /** Ждёт кадр, из которого pick достанет ответ. Ошибка из pick это тоже ответ. */
  wait<T>(pick: (frame: Frame) => T | undefined, ms: number): Promise<T> {
    return new Promise((resolve, reject) => {
      const end = () => {
        clearTimeout(timer)
        this.waiting.delete(waiting)
      }
      const fail = (error: Error) => {
        end()
        reject(error)
      }
      const waiting: Waiting = {
        fail,
        hear: (frame) => {
          try {
            const answer = pick(frame)
            if (answer === undefined) return false
            end()
            resolve(answer)
          } catch (error) {
            fail(error as Error)
          }
          return true
        },
      }
      const timer = setTimeout(() => fail(new Error('Fox не отвечает')), ms)
      this.waiting.add(waiting)
      if (this.socket.destroyed) fail(new Error('Fox закрыл соединение'))
    })
  }

  private read(chunk: Buffer): void {
    try {
      for (const frame of this.reader.push(chunk))
        if (![...this.waiting].some(({ hear }) => hear(frame))) this.onFrame(frame)
    } catch (error) {
      // Поток испорчен: где начинается следующий кадр, уже не узнать.
      console.error(new Date().toISOString(), 'Fox', error)
      this.close()
    }
  }
}
