// Готовая сборка приложения: на ней идут сценарии в браузере.
import { resolve } from 'node:path'
import { serveFolder } from './files.ts'

export const serveApp = () => serveFolder(resolve('apps/web/dist/site'))
