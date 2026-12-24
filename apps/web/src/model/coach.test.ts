import { Board } from '@tropa/go'
import { beforeEach, expect, test, vi } from 'vitest'

const request = vi.fn()
const hasServer = vi.fn(() => true)
vi.mock('../platform/index.ts', async (original) => ({
  ...(await original<object>()),
  request,
  hasServer,
}))

const advice = {
  win: 0.7,
  lead: 3.5,
  moves: [
    { point: 'ee', visits: 40, win: 0.7, lead: 3.5 },
    { point: null, visits: 10, win: 0.2, lead: -8 },
  ],
}
const question = { board: new Board(9), color: 'B' as const, komi: 6.5 }

/** Модуль помнит, что программы нет, поэтому каждому тесту нужен свежий. */
async function coach() {
  vi.resetModules()
  return import('./coach.ts')
}

beforeEach(() => {
  vi.useRealTimers()
  request.mockReset()
  hasServer.mockReturnValue(true)
})

test('ответ программы становится ходом, пас не попадает в кандидаты', async () => {
  request.mockResolvedValue({ advice: [advice] })
  const [move] = (await (await coach()).askCoach([question], 300))!
  expect(move).toMatchObject({ point: 'ee', win: 0.7, lead: 3.5, visits: 50 })
  expect(move!.candidates).toEqual([{ point: 'ee', visits: 40, win: 0.7 }])
  expect(request).toHaveBeenCalledWith('POST /api/advice', {
    positions: [expect.objectContaining({ size: 9, turn: 'B', komi: 6.5 })],
    visits: 300,
  })
})

test('нет программы: null, и больше сервер не спрашиваем', async () => {
  request.mockResolvedValue({ advice: null })
  const { askCoach } = await coach()
  expect(await askCoach([question], 300)).toBeNull()
  expect(await askCoach([question], 300)).toBeNull()
  expect(request).toHaveBeenCalledTimes(1)
})

test('без сервера запроса нет', async () => {
  hasServer.mockReturnValue(false)
  expect(await (await coach()).askCoach([question], 300)).toBeNull()
  expect(request).not.toHaveBeenCalled()
})

test('обрыв связи не выключает подсказки насовсем', async () => {
  request.mockRejectedValueOnce(new Error('связь')).mockResolvedValue({ advice: [advice] })
  const { askCoach } = await coach()
  expect(await askCoach([question], 300)).toBeNull()
  expect(await askCoach([question], 300)).toHaveLength(1)
})

test('программа молчит: через несколько секунд думаем сами', async () => {
  const { askCoach } = await coach()
  vi.useFakeTimers()
  request.mockReturnValue(new Promise(() => {}))
  const answer = askCoach([question], 300)
  await vi.advanceTimersByTimeAsync(7000)
  expect(await answer).toBeNull()
})
