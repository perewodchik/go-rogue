import type { Engine } from '../types.ts'
import { type Answer, type FromWorker, type Job, pack, type ToWorker } from './messages.ts'

interface Waiting {
  resolve(answer: Answer): void
  reject(reason: unknown): void
}

/** Договор Engine поверх потока. Отменённый запрос отвечает сразу, поток узнаёт об отмене следом. */
export function engineOver(worker: Worker): Engine {
  const waiting = new Map<number, Waiting>()
  let lastId = 0
  const send = (message: ToWorker) => worker.postMessage(message)

  worker.addEventListener('message', ({ data }: MessageEvent<FromWorker>) => {
    const request = waiting.get(data.id)
    waiting.delete(data.id)
    if ('error' in data) request?.reject(new Error(data.error))
    else request?.resolve(data.answer)
  })
  worker.addEventListener('error', (event) => {
    for (const { reject } of waiting.values()) reject(new Error(event.message))
    waiting.clear()
  })

  function ask<T extends Answer>(job: Job, signal?: AbortSignal): Promise<T> {
    if (signal?.aborted) return Promise.reject(signal.reason)
    const id = ++lastId
    return new Promise<Answer>((resolve, reject) => {
      const cancel = () => {
        waiting.delete(id)
        send({ cancel: id })
        reject(signal!.reason)
      }
      signal?.addEventListener('abort', cancel, { once: true })
      const settle = () => signal?.removeEventListener('abort', cancel)
      waiting.set(id, {
        resolve: (answer) => (settle(), resolve(answer)),
        reject: (reason) => (settle(), reject(reason)),
      })
      send({ id, job })
    }) as Promise<T>
  }

  return {
    move: ({ board, ...terms }, signal) => ask({ call: 'move', board: pack(board), ...terms }, signal),
    read: ({ board, ...terms }, signal) => ask({ call: 'read', board: pack(board), ...terms }, signal),
    settle: (board, color, playouts, signal) =>
      ask({ call: 'settle', board: pack(board), color, playouts }, signal),
    ownership: (board, color, playouts, signal) =>
      ask({ call: 'ownership', board: pack(board), color, playouts }, signal),
    calm: (board, playouts, signal) => ask({ call: 'calm', board: pack(board), playouts }, signal),
  }
}
