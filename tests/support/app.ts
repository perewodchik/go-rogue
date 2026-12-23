// Какое приложение проверяем: прототип или новое. Сценарии и снимки одинаковые для обоих.
import { resolve } from 'node:path'
import { serveFolder } from './files.ts'

export type Target = 'old' | 'new'
export const target: Target = process.env['TROPA_APP'] === 'new' ? 'new' : 'old'

export const serveApp = (which: Target = target) =>
  serveFolder(resolve(which === 'old' ? 'design/concepts/tropa' : 'apps/web/dist/site'))
