// Сервер «Тропы»: отдаёт приложение, хранит аккаунты, ведёт партии по ссылке, принимает замечания.
// node apps/server/src/main.ts [порт] [--lan] [--open] [--proxy] [--data папка]
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { createServer } from 'node:http'
import type { ServerInfo } from '@tropa/protocol'
import { findKatago } from './advice/places.ts'
import { createApi } from './api.ts'
import { createListener } from './http/listener.ts'
import { networkAddresses } from './http/origin.ts'
import { startServices } from './services.ts'
import { readSettings } from './settings.ts'

const settings = readSettings(process.argv.slice(2))
const { port, lan, open, data, site } = settings
const home = `http://localhost:${port}/`

if (!existsSync(site)) {
  console.error(`Приложение ещё не собрано: нет папки ${site}. Соберите его: npm run build`)
  process.exit(1)
}

const services = startServices(settings)
const listener = createListener(settings, createApi(services, settings))
const server = createServer((req, res) => void listener(req, res))
server.headersTimeout = 15e3
server.requestTimeout = 90e3
server.keepAliveTimeout = 20e3
server.maxHeadersCount = 60

server.on('error', (error: NodeJS.ErrnoException) => {
  if (error.code !== 'EADDRINUSE') throw error
  void explainBusyPort()
})
server.listen(port, lan ? '0.0.0.0' : '127.0.0.1', () => {
  console.log(`Тропа го: ${home}`)
  console.log(lan ? networkHint() : LOCAL_HINT)
  console.log(findKatago() ? 'Подсказки: KataGo' : 'Подсказки: свой движок. Сильнее: npm run katago')
  console.log(`Данные: ${data}\nОстановить: Ctrl+C`)
  if (open) openInBrowser(home)
})

const LOCAL_HINT =
  'Виден только на этом компьютере. Чтобы играть с другом в одной сети Wi-Fi, запустите start-lan.cmd или добавьте --lan.'

function networkHint(): string {
  const links = networkAddresses().map((address) => `  http://${address}:${port}/`)
  if (!links.length) return 'Сеть не найдена: подключитесь к Wi-Fi.'
  return ['Для друга в вашей сети:', ...links].join('\n')
}

/** Второй запуск просто открывает уже работающую «Тропу». */
async function explainBusyPort(): Promise<void> {
  const ours = await fetch(`http://127.0.0.1:${port}/api/info`)
    .then((response) => response.json() as Promise<ServerInfo>)
    .then((info) => info.app === 'tropa')
    .catch(() => false)
  if (ours) {
    console.log(`«Тропа» уже запущена: ${home}`)
    if (open) openInBrowser(home)
  } else {
    console.error(`Порт ${port} занят другой программой. Укажите другой: npm start -- 8200`)
    process.exitCode = 1
  }
  services.store.close()
}

function openInBrowser(url: string): void {
  const commands: Partial<Record<NodeJS.Platform, [string, string[]]>> = {
    win32: ['cmd', ['/c', 'start', '', url]],
    darwin: ['open', [url]],
  }
  const [command, args] = commands[process.platform] ?? ['xdg-open', [url]]
  spawn(command, args, { stdio: 'ignore', detached: true })
    .on('error', () => {})
    .unref()
}

function stop(): void {
  services.stop()
  server.close(() => {
    services.store.close()
    process.exit(0)
  })
  server.closeAllConnections()
  setTimeout(() => process.exit(0), 1500).unref()
}
process.on('SIGINT', stop)
process.on('SIGTERM', stop)
// Остановка по каналу: для проверок на Windows.
process.on('message', (message) => {
  if (message === 'stop') stop()
})
