// Сервер «Тропы». Пока только раздаёт готовое приложение, остальное добавит этап 2.
import { spawn } from 'node:child_process'
import { createServer } from 'node:http'
import { resolve } from 'node:path'
import { staticFiles } from './http/static.ts'

const args = process.argv.slice(2)
const port = Number(args.find((arg) => /^\d+$/.test(arg)) ?? 8147)
const serve = staticFiles(resolve(import.meta.dirname, '../../web/dist/site'))

createServer((req, res) => {
  if (req.url === '/api/info') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' })
    res.end(JSON.stringify({ app: 'tropa', v: 1 }))
    return
  }
  // Значка пока нет, а ошибка в консоли ни к чему.
  if (req.url === '/favicon.ico') {
    res.writeHead(204, { 'Cache-Control': 'max-age=86400' })
    res.end()
    return
  }
  serve(req, res, (req.url ?? '/').split(/[?#]/)[0] ?? '/')
}).listen(port, '127.0.0.1', () => {
  const home = `http://localhost:${port}/`
  console.log(`Тропа го: ${home}`)
  if (args.includes('--open')) openInBrowser(home)
})

function openInBrowser(url: string): void {
  const [command, parts]: [string, string[]] =
    process.platform === 'win32'
      ? ['cmd', ['/c', 'start', '', url]]
      : [process.platform === 'darwin' ? 'open' : 'xdg-open', [url]]
  spawn(command, parts, { stdio: 'ignore', detached: true })
    .on('error', () => {})
    .unref()
}
