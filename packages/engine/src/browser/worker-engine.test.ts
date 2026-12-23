// Поток заменён каналом: проверяем обмен сообщениями и отмену, а не браузер.
import { Board } from '@tropa/go'
import { expect, test } from 'vitest'
import type { Job, ToWorker } from './messages.ts'
import { unpack } from './messages.ts'
import { engineOver } from './worker-engine.ts'

function fakeWorker(answer: (job: Job) => unknown) {
  const target = new EventTarget()
  const seen: ToWorker[] = []
  const worker = Object.assign(target, {
    postMessage(message: ToWorker) {
      const copy = structuredClone(message)
      seen.push(copy)
      if ('cancel' in copy) return
      const reply = answer(copy.job)
      if (reply === undefined) return
      queueMicrotask(() =>
        target.dispatchEvent(new MessageEvent('message', { data: { id: copy.id, answer: reply } })),
      )
    },
  })
  return { worker: worker as unknown as Worker, seen }
}

test('доска доходит до потока целой: камни, ко, снятые', async () => {
  const board = Board.from({ size: 5, black: ['ba', 'ab', 'cb', 'bc'], white: ['ca', 'db', 'cc'] })
  board.play({ color: 'W', point: 'bb' })
  let arrived: Board | null = null
  const { worker } = fakeWorker((job) => {
    arrived = unpack(job.board)
    return true
  })
  await engineOver(worker).calm(board)
  expect(arrived!.stones()).toEqual(board.stones())
  expect(arrived!.ko).toBe('cb')
  expect(arrived!.capturedBy('W')).toBe(1)
})

test('отмена отвечает сразу и доходит до потока', async () => {
  const { worker, seen } = fakeWorker(() => undefined)
  const control = new AbortController()
  const asked = engineOver(worker).settle(new Board(9), 'B', 10, control.signal)
  control.abort(new Error('ушли со стола'))
  await expect(asked).rejects.toThrow('ушли со стола')
  expect(seen.at(-1)).toEqual({ cancel: 1 })
})
