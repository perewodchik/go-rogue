// Записывает, что делает человек, и порциями отправляет на свой сервер. Без сервера не записывает ничего.
import type { JourneyStep, NewSteps, StepData, VisitInfo } from '@tropa/protocol'
import { request, ServerError } from './http.ts'
import { hasServer } from './site.ts'
import { readText, writeText } from './storage.ts'

const PAUSE = 5000
/** Столько без дела, и это уже новый заход. */
const IDLE = 30 * 60e3
const VISIT = 'tropa.visit'
const DEVICE = 'tropa.device'
const QUIET = 'tropa.quiet'
/** Сколько сервер берёт за раз и сколько держим, пока нет связи. */
const BATCH = 100
const MOST = 1000

interface Around {
  page(): string
  info(): VisitInfo
}
let around: Around | null = null
let waiting: { visit: string; step: JourneyStep }[] = []
let timer: ReturnType<typeof setTimeout> | undefined
let isBusy = false
let isOff = false
let visit = ''
let last = 0

const newId = (): string =>
  Array.from(crypto.getRandomValues(new Uint8Array(12)), (byte) => byte.toString(16).padStart(2, '0')).join(
    '',
  )

function deviceId(): string {
  const known = readText(DEVICE)
  if (known) return known
  const id = newId()
  writeText(DEVICE, id)
  return id
}
/** Перезагрузка страницы продолжает заход. */
function visitId(now: number): string {
  if (visit && now - last < IDLE) return visit
  const [known = '', seen] = visit ? [] : (readSession() ?? '').split(' ')
  visit = known && now - Number(seen) < IDLE ? known : newId()
  return visit
}
function readSession(): string | null {
  try {
    return sessionStorage.getItem(VISIT)
  } catch {
    return null
  }
}
function keepSession(): void {
  try {
    sessionStorage.setItem(VISIT, `${visit} ${last}`)
  } catch {
    // Хранилище закрыто: после перезагрузки начнётся новый заход.
  }
}

/** Записать событие. Текст, который человек набирает, и пароли сюда не передаём. */
export function note(name: string, data: Record<string, StepData[string] | undefined> = {}): void {
  if (!around || isOff) return
  const now = Date.now()
  const mine = visitId(now)
  // Время ещё и номер события, поэтому двух одинаковых быть не должно.
  last = Math.max(now, last + 1)
  const known = Object.entries(data).filter(([, value]) => value !== undefined)
  const step = { at: last, name, page: around.page(), data: Object.fromEntries(known) as StepData }
  waiting.push({ visit: mine, step })
  if (waiting.length > MOST) waiting.shift()
  keepSession()
  if (waiting.length >= BATCH) void send()
  else timer ??= setTimeout(() => void send(), PAUSE)
}

/** За раз уходят события одного захода. */
async function send(): Promise<void> {
  clearTimeout(timer)
  timer = undefined
  if (isBusy || !waiting.length) return
  const from = waiting[0]!.visit
  const other = waiting.findIndex((one) => one.visit !== from)
  const part = waiting.slice(0, other > 0 ? Math.min(other, BATCH) : BATCH)
  waiting = waiting.slice(part.length)
  isBusy = true
  const steps = part.map(({ step }) => step)
  const batch: NewSteps = { visit: from, device: deviceId(), info: around!.info(), steps }
  try {
    await request('POST /api/journey', batch, { keepalive: true })
  } catch (error) {
    // Сервер старый или порция ему не подошла: второй раз она не подойдёт тоже.
    const code = error instanceof ServerError ? error.code : ''
    if (code === 'none') isOff = true
    else if (code === 'offline' || code === 'slow') waiting = [...part, ...waiting]
  }
  isBusy = false
  if (waiting.length && !isOff) timer ??= setTimeout(() => void send(), PAUSE)
}

/**
 * Проверки сайта в путь людей не попадают: браузером управляет программа, или страницу открыли с ?quiet.
 * Браузер запомнит ?quiet, а ?quiet=0 включит запись даже под программой.
 */
function isQuiet(): boolean {
  const asked = new URLSearchParams(location.search).get('quiet')
  if (asked !== null) writeText(QUIET, asked === '0' ? '0' : '1')
  const known = asked ?? readText(QUIET)
  return known === null ? navigator.webdriver || /Headless/.test(navigator.userAgent) : known !== '0'
}

/** Начать запись. С этого места note() работает. */
export function startJourney(place: Around): void {
  if (!hasServer() || isQuiet()) return
  around = place
  deviceId()
  document.addEventListener('visibilitychange', () => {
    note(document.hidden ? 'hide' : 'show')
    if (document.hidden) void send()
  })
  addEventListener('pagehide', () => void send())
}
