// Движок в отдельном потоке. Передышки реже, чем на странице: рисовать здесь нечего,
// они нужны только чтобы услышать отмену.
import { createInlineEngine } from '../inline.ts'
import { type Answer, type FromWorker, type Job, type ToWorker, unpack } from './messages.ts'

const engine = createInlineEngine({ slice: 40 })
const running = new Map<number, AbortController>()
const reply = (message: FromWorker) => postMessage(message)

function run(job: Job, signal: AbortSignal): Promise<Answer> {
  const board = unpack(job.board)
  if (job.call === 'move') return engine.move({ ...job, board }, signal)
  if (job.call === 'read') return engine.read({ ...job, board }, signal)
  if (job.call === 'calm') return engine.calm(board, job.playouts)
  return engine[job.call](board, job.color, job.playouts)
}

addEventListener('message', async ({ data }: MessageEvent<ToWorker>) => {
  if ('cancel' in data) return running.get(data.cancel)?.abort()
  const { id, job } = data
  const control = new AbortController()
  running.set(id, control)
  try {
    reply({ id, answer: await run(job, control.signal) })
  } catch (error) {
    if (!control.signal.aborted) reply({ id, error: String(error) })
  } finally {
    running.delete(id)
  }
})
