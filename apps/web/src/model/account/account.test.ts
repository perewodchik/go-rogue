// Обмен с сервером без сервера: ответы подставлены, видно, что и когда уходит.
import { beforeEach, describe, expect, it, vi } from 'vitest'

const http = vi.hoisted(() => {
  const store = new Map<string, string>()
  Object.assign(globalThis, {
    localStorage: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => void store.set(key, value),
      removeItem: (key: string) => void store.delete(key),
    },
  })
  return { store, answer: vi.fn<(endpoint: string, body?: unknown) => Promise<unknown>>() }
})
vi.mock('../../platform/index.ts', async (load) => ({
  ...(await load<object>()),
  hasServer: () => true,
  request: (endpoint: string, body?: unknown) => http.answer(endpoint, body),
}))

const { ServerError } = await import('../../platform/index.ts')
const { useAccount, readMark, writeGuest, readUnsent } = await import('./identity.ts')
const { login, logout, guestLeftover, claimGuest, leaveGuest } = await import('./session.ts')
const { noticeChange } = await import('./sync.ts')
const { getSaved, replaceSaved, onLocalChange } = await import('../saved/store.ts')
const { blank } = await import('../saved/v1.ts')
const { finishStep } = await import('../progress.ts')
onLocalChange(noticeChange)

const me = { login: 'sveta', name: 'Света', face: 'hero-b', lang: 'ru', since: 1 }
const far = { ...blank(), hero: { name: 'Света', face: 'hero-b' as const }, done: { '0.01': 1 as const } }
const sent = (endpoint: string) => http.answer.mock.calls.filter(([name]) => name === endpoint)

beforeEach(async () => {
  vi.useFakeTimers()
  http.answer.mockReset()
  http.store.clear()
  http.store.set('tropa.lang', 'ru')
  useAccount.setState({ user: null, server: 'on' })
  replaceSaved({ ...blank(), done: { '0.05': 1 } }, { fromServer: true })
  http.answer.mockResolvedValueOnce({ me, state: far, rev: 4, at: 10 })
  await login({ login: 'sveta', password: 'x' })
  http.answer.mockResolvedValue({ rev: 5 })
})

describe('отправка прогресса', () => {
  it('уходит один раз через полторы секунды после последнего изменения', async () => {
    finishStep('0.02')
    await vi.advanceTimersByTimeAsync(1000)
    finishStep('0.03')
    await vi.advanceTimersByTimeAsync(1499)
    expect(sent('PUT /api/state')).toHaveLength(0)
    expect(readMark()).toMatchObject({ dirty: true, rev: 4 })
    await vi.advanceTimersByTimeAsync(1)
    expect(sent('PUT /api/state')).toHaveLength(1)
    expect(readMark()).toMatchObject({ dirty: false, rev: 5 })
  })

  it('на другом устройстве новее: сливает и отправляет ещё раз с новым номером', async () => {
    const theirs = { ...far, done: { '0.01': 1, '0.07': 1 } }
    http.answer.mockRejectedValueOnce(new ServerError('conflict', { state: theirs, rev: 9, at: 1 }, 409))
    finishStep('0.02')
    await vi.advanceTimersByTimeAsync(1500)
    expect(getSaved().done).toEqual({ '0.01': 1, '0.02': 1, '0.07': 1 })
    await vi.advanceTimersByTimeAsync(60)
    expect(sent('PUT /api/state').map(([, body]) => (body as { rev: number }).rev)).toEqual([4, 9])
  })

  it('связи нет: пробует снова через двадцать секунд', async () => {
    http.answer.mockRejectedValueOnce(new ServerError('offline'))
    finishStep('0.02')
    await vi.advanceTimersByTimeAsync(1500 + 19_999)
    expect(sent('PUT /api/state')).toHaveLength(1)
    await vi.advanceTimersByTimeAsync(1)
    expect(sent('PUT /api/state')).toHaveLength(2)
    expect(readMark()).toMatchObject({ dirty: false })
  })

  it('вход закончился: неотправленное отложено, возвращается гость', async () => {
    http.answer.mockRejectedValueOnce(new ServerError('auth', {}, 401))
    finishStep('0.02')
    await vi.advanceTimersByTimeAsync(1500)
    expect(useAccount.getState().user).toBeNull()
    expect(getSaved().done).toEqual({ '0.05': 1 })
    expect(readUnsent('sveta')?.state.done).toEqual({ '0.01': 1, '0.02': 1 })
  })
})

describe('гость этого браузера', () => {
  it('после входа ждёт отдельно и возвращается после выхода', async () => {
    expect(getSaved()).toMatchObject({ done: { '0.01': 1 }, hero: { name: 'Света' } })
    expect(guestLeftover(getSaved())).toEqual({ lessons: 1, games: 0 })
    await logout()
    expect(getSaved().done).toEqual({ '0.05': 1 })
  })
  it('переносится в аккаунт', async () => {
    await claimGuest()
    expect(getSaved().done).toEqual({ '0.01': 1, '0.05': 1 })
    expect(guestLeftover(getSaved())).toBeNull()
    expect(sent('POST /api/auth/claim')).toHaveLength(1)
  })
  it('отказ переносить запоминается', () => {
    leaveGuest()
    expect(guestLeftover(getSaved())).toBeNull()
  })
  it('пустого не предлагаем', () => {
    writeGuest(blank())
    expect(guestLeftover(getSaved())).toBeNull()
  })
})
