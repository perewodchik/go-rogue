// Последние ошибки страницы: они уходят вместе с замечанием. Собирать начинаем раньше, чем откроется экран.
export interface PageError {
  time: string
  msg: string
  /** Файл или цепочка вызовов. */
  at: string
  times?: number
}
const MOST = 10
const errors: PageError[] = []
let onError: (error: PageError) => void = () => {}
/** Счётчик посещений режут блокировщики рекламы. Это не наша ошибка. */
const isCounter = (file: string | null) => !!file?.startsWith('/_vercel/')

function add(message: unknown, at = ''): void {
  const msg = String(message).slice(0, 400)
  const last = errors.at(-1)
  if (last?.msg === msg && last.at === at) {
    last.times = (last.times ?? 1) + 1
    return
  }
  errors.push({ time: new Date().toISOString(), msg, at })
  onError(errors.at(-1)!)
  if (errors.length > MOST) errors.shift()
}

const callsOf = (error: unknown): string =>
  ((error as Error | null)?.stack ?? '')
    .split('\n')
    .filter((line) => /:\d+:\d+/.test(line))
    .slice(0, 4)
    .map((line) => line.trim().replace(/https?:\/\/[^/]+\//g, ''))
    .join(' < ')

export function watchErrors(listener = onError): void {
  onError = listener
  addEventListener(
    'error',
    (event) => {
      const { target } = event
      if (target instanceof Element) {
        const file = target.getAttribute('src') ?? target.getAttribute('href')
        if (isCounter(file)) return
        return add('Не загрузился файл', file?.slice(0, 200))
      }
      add(event.message, callsOf(event.error) || `${event.filename}:${event.lineno}`)
    },
    true,
  )
  addEventListener('unhandledrejection', ({ reason }) =>
    add((reason as Error | null)?.message ?? reason, callsOf(reason)),
  )
}
export const pageErrors = (): readonly PageError[] => errors
