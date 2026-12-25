// Одно соединение с OGS на всю страницу. Живёт, пока кому-то нужно.
// Сообщения это [имя, данные, номер]. На сообщение с номером приходит [номер, ответ, ошибка].
import { i18n } from '@tropa/i18n'
import { api } from './api.ts'
import { getKept, keepUser, type LinkStatus, logout, useOgs } from './session.ts'
import type { OgsBot, OgsUser } from './types.ts'
import { OGS } from '../../../platform/index.ts'

type Listener = (data: never) => void
const listeners = new Map<string, Set<Listener>>()
type Answer = (data: unknown, error?: { message?: string }) => void
const waiting = new Map<number, Answer>()

const PING = 10_000
const LINGER = 4000
const FIRST_WAIT = 800
const LONGEST_WAIT = 20_000

let socket: WebSocket | null = null
let holders = 0
let asked = 0
let tries = 0
let drift = 0
let pinging: ReturnType<typeof setInterval> | undefined
let reopening: ReturnType<typeof setTimeout> | undefined
let leaving: ReturnType<typeof setTimeout> | undefined

/** Время по часам OGS. */
export const ogsNow = (): number => Date.now() + drift
export const isOnline = (): boolean => useOgs.getState().status === 'on'
const setStatus = (status: LinkStatus) => useOgs.setState({ status })

export function on<T>(name: string, listener: (data: T) => void): () => void {
  if (!listeners.has(name)) listeners.set(name, new Set())
  listeners.get(name)!.add(listener as Listener)
  return () => void listeners.get(name)?.delete(listener as Listener)
}
const tell = (name: string, data: unknown) =>
  listeners.get(name)?.forEach((listener) => listener(data as never))

/** Вызывает listener каждый раз, когда связь появилась. */
export const onOnline = (listener: () => void): (() => void) =>
  useOgs.subscribe(({ status }, was) => {
    if (status === 'on' && was.status !== 'on') listener()
  })

/** Просит держать соединение. Возвращает функцию «больше не нужно». */
export function hold(): () => void {
  holders++
  clearTimeout(leaving)
  if (!socket) open()
  let isHeld = true
  return () => {
    if (!isHeld) return
    isHeld = false
    if (!--holders) leaving = setTimeout(drop, LINGER)
  }
}
/** Возвращает, ушло ли сообщение. */
export function send(name: string, data: object, id?: number): boolean {
  if (socket?.readyState !== WebSocket.OPEN) return false
  socket.send(JSON.stringify(id === undefined ? [name, data] : [name, data, id]))
  return true
}
export function ask<T>(name: string, data: object, ms = 9000): Promise<T> {
  const { t } = i18n.now
  return new Promise((resolve, reject) => {
    const id = ++asked
    if (!send(name, data, id)) return reject(new Error(t('Нет связи с OGS')))
    const timer = setTimeout(() => {
      waiting.delete(id)
      reject(new Error(t('OGS не отвечает')))
    }, ms)
    waiting.set(id, (answer, error) => {
      clearTimeout(timer)
      if (error) reject(new Error(error.message || JSON.stringify(error)))
      else resolve(answer as T)
    })
  })
}

function drop(): void {
  clearInterval(pinging)
  clearTimeout(reopening)
  reopening = undefined
  const old = socket
  socket = null
  old?.close()
  setStatus('off')
}
function open(): void {
  clearTimeout(reopening)
  reopening = undefined
  setStatus('wait')
  const mine = (socket = new WebSocket(OGS.replace(/^http/, 'ws')))
  const key = accountKey()
  mine.onopen = async () => {
    const jwt = await key
    if (socket !== mine) return
    tries = 0
    tell('opened', null)
    ping()
    pinging = setInterval(ping, PING)
    await introduce(jwt)
    if (socket === mine) setStatus('on')
  }
  mine.onmessage = ({ data }) => {
    if (socket === mine) receive(data as string)
  }
  mine.onclose = () => {
    if (socket !== mine) return
    clearInterval(pinging)
    socket = null
    setStatus(tries > 1 ? 'lost' : 'wait')
    reopening = setTimeout(open, Math.min(LONGEST_WAIT, FIRST_WAIT * 2 ** tries++))
  }
}
/** Вошли или вышли: кто мы, OGS спрашивает в начале, поэтому нужно новое соединение. */
useOgs.subscribe(({ isLogged }, was) => {
  if (isLogged === was.isLogged) return
  drop()
  if (holders) open()
})

interface Config {
  user_jwt?: string
  user?: { id: number; username: string; ranking: number; anonymous?: boolean }
}
/** Ключ для соединения. Гостю он не нужен. */
async function accountKey(): Promise<string> {
  const { token, isSite } = getKept()
  if (!token && !isSite) return ''
  try {
    const { user_jwt = '', user } = await api<Config>('ui/config')
    // OGS закрыл вход: дальше только смотреть, пока не войдут снова.
    if (isSite && user?.anonymous) logout()
    if (user && !user.anonymous) keepUser({ id: user.id, name: user.username, rank: user.ranking })
    return user_jwt
  } catch (error) {
    useOgs.setState({ fault: (error as Error).message })
    return ''
  }
}
async function introduce(jwt: string): Promise<void> {
  // Гостю можно смотреть и без ответа.
  const known = await ask<Partial<OgsUser> | null>('authenticate', { jwt }).catch(() => undefined)
  const { user } = useOgs.getState()
  if (known !== undefined && user && known?.id !== user.id)
    useOgs.setState({ fault: i18n.now.t('OGS не узнал аккаунт. Выйдите и войдите снова.') })
}
const ping = () => send('net/ping', { client: Date.now(), drift: Math.round(drift), latency: 0 })

function receive(text: string): void {
  let message: [string | number, unknown, { message?: string }?]
  try {
    message = JSON.parse(text) as typeof message
  } catch {
    return
  }
  const [name, data, error] = message
  if (typeof name === 'number') {
    const answer = waiting.get(name)
    waiting.delete(name)
    return answer?.(data, error)
  }
  if (name === 'net/pong') {
    const { server, client } = data as { server: number; client: number }
    drift = server - (client + Date.now()) / 2
  }
  if (name === 'active-bots') useOgs.setState({ bots: data as Record<string, OgsBot> })
  tell(name, data)
}
