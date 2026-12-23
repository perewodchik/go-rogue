// Приложение с обновлением на лету и сервер рядом: npm run dev. Данные разработки лежат в .work/data.
import { spawn } from 'node:child_process'

const port = process.env.TROPA_PORT ?? '8147'
const env = { ...process.env, TROPA_SERVER: `http://127.0.0.1:${port}` }
const node = (...args) => spawn(process.execPath, args, { stdio: 'inherit', env })

const children = [
  node('--watch', 'apps/server/src/main.ts', port, '--data', '.work/data'),
  node('node_modules/vite/bin/vite.js', '--config', 'apps/web/vite.config.ts', ...process.argv.slice(2)),
]
const stop = () => children.forEach((child) => child.kill())
children.forEach((child) => child.on('exit', stop))
process.on('SIGINT', stop)
process.on('SIGTERM', stop)
