// Связь со своим сервером. Без метки сервера в странице не уходит ни одного запроса.
import {
  type Endpoint,
  type ErrorBody,
  type ErrorCode,
  type RequestOf,
  type ResponseOf,
  SERVER_MARK,
} from '@tropa/protocol'

/** Метку в страницу ставит сам сервер. */
export const hasServer = (): boolean =>
  typeof document !== 'undefined' &&
  /^https?:$/.test(location.protocol) &&
  !!document.querySelector(`meta[name="${SERVER_MARK}"]`)

/** Адрес страницы без своего раздела и файла: от него считаются запросы и ссылки на партии. */
export const siteUrl = (): string => location.href.split(/[?#]/)[0]!.replace(/[^/]*$/, '')

/** Страница открыта на этом же компьютере: ссылка на неё у других не откроется. */
export const isLocalSite = (): boolean =>
  /^(localhost|127\.0\.0\.1|\[::1\]|.*\.localhost)$/.test(location.hostname)

/** Страницу открыли по адресу домашней сети. */
export const isHomeNetwork = (): boolean => /^(10|192\.168|172\.(1[6-9]|2\d|3[01]))\./.test(location.hostname)

/** Отказ сервера или связи. Слова подбирает errorText. */
export class ServerError extends Error {
  readonly code: ErrorCode | 'offline'
  readonly body: Partial<ErrorBody>
  readonly status: number

  constructor(code: ErrorCode | 'offline', body: Partial<ErrorBody> = {}, status = 0) {
    super(code)
    this.code = code
    this.body = body
    this.status = status
  }
}

type NoBody<E extends Endpoint> = E extends `GET ${string}` ? undefined : RequestOf<E>
interface Extra {
  /** Чем заменить :id в адресе. */
  id?: string
  query?: Record<string, string | number | undefined>
}

function addressOf(path: string, { id = '', query = {} }: Extra): string {
  const url = new URL(path.slice(1).replace(':id', encodeURIComponent(id)), siteUrl())
  for (const [name, value] of Object.entries(query))
    if (value !== undefined) url.searchParams.set(name, String(value))
  return url.href
}

export async function request<E extends Endpoint>(
  endpoint: E,
  body?: NoBody<E>,
  extra: Extra = {},
): Promise<ResponseOf<E>> {
  if (!hasServer()) throw new ServerError('offline')
  const [method, path] = endpoint.split(' ') as [string, string]
  const options: RequestInit = { method, credentials: 'same-origin' }
  if (method !== 'GET')
    Object.assign(options, {
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body ?? {}),
    })
  const response = await fetch(addressOf(path, extra), options).catch(() => null)
  const answer: unknown = await response?.json().catch(() => null)
  if (!response || !answer) throw new ServerError('offline', {}, response?.status)
  if (response.ok) return answer as ResponseOf<E>
  const failure = answer as ErrorBody
  throw new ServerError(failure.error || 'server', failure, response.status)
}

const FIRST_WAIT = 1000
const LONGEST_WAIT = 15_000

/** Живые обновления. После обрыва подключается сам. Возвращает функцию «закрыть». */
export function listen<T>(
  endpoint: Extract<Endpoint, `GET ${string}`>,
  id: string,
  onData: (data: T) => void,
  onLink: (alive: boolean) => void = () => {},
): () => void {
  let source: EventSource
  let closed = false
  let timer: ReturnType<typeof setTimeout> | undefined
  let wait = FIRST_WAIT
  const open = () => {
    source = new EventSource(addressOf(endpoint.split(' ')[1]!, { id }))
    source.onopen = () => {
      wait = FIRST_WAIT
      onLink(true)
    }
    source.onmessage = (event) => {
      const data = parse<T>(event.data as string)
      if (data) onData(data)
    }
    source.onerror = () => {
      if (closed) return
      onLink(false)
      // Обрыв браузер чинит сам, а после отказа сервера пробуем мы.
      if (source.readyState !== EventSource.CLOSED) return
      clearTimeout(timer)
      timer = setTimeout(open, wait)
      wait = Math.min(LONGEST_WAIT, wait * 2)
    }
  }
  // Ушли со страницы: браузер держит её про запас вместе с соединением,
  // и соперник думал бы, что мы за доской.
  const hide = () => {
    clearTimeout(timer)
    source.close()
  }
  const show = (event: PageTransitionEvent) => {
    if (event.persisted && !closed) open()
  }
  addEventListener('pagehide', hide)
  addEventListener('pageshow', show)
  open()
  return () => {
    closed = true
    hide()
    removeEventListener('pagehide', hide)
    removeEventListener('pageshow', show)
  }
}

function parse<T>(text: string): T | null {
  try {
    return JSON.parse(text) as T
  } catch {
    return null
  }
}
