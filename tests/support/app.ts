// Готовая сборка приложения: на ней идут сценарии в браузере.
import { resolve } from 'node:path'
import { serveFolder } from './files.ts'

/** TROPA_SITE: другая папка со сборкой, чтобы две проверки сразу не мешали друг другу. */
export const serveApp = () => serveFolder(resolve(process.env['TROPA_SITE'] ?? 'apps/web/dist/site'))
