import { resolve } from 'node:path'

export interface Settings {
  port: number
  /** Открыть для домашней сети. Без этого сервер виден только этому компьютеру. */
  lan: boolean
  /** Сервер стоит за Caddy или nginx: верить заголовкам X-Forwarded-For и X-Forwarded-Proto. */
  proxy: boolean
  /** Открыть страницу в браузере. */
  open: boolean
  /** Где лежат база и замечания. */
  data: string
  /** Готовая сборка приложения. */
  site: string
}

const HOME = resolve(import.meta.dirname, '..')

/** main.ts [порт] [--lan] [--open] [--proxy] [--data папка] [--site папка] */
export function readSettings(args: string[], env: NodeJS.ProcessEnv = process.env): Settings {
  const after = (flag: string) => (args.includes(flag) ? args[args.indexOf(flag) + 1] : undefined)
  const isValue = (i: number) => ['--data', '--site'].includes(args[i - 1] ?? '')
  const port = args.find((arg, i) => /^\d+$/.test(arg) && !isValue(i))
  return {
    port: Number(port ?? env['PORT'] ?? 8137),
    lan: args.includes('--lan'),
    proxy: args.includes('--proxy'),
    open: args.includes('--open'),
    data: resolve(after('--data') ?? `${HOME}/data`),
    site: resolve(after('--site') ?? `${HOME}/../web/dist/site`),
  }
}
