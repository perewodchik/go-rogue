// Свой сервер с пустой базой в .work: настоящая база прототипа не участвует.
import { spawn, type ChildProcess } from 'node:child_process'
import { mkdirSync, rmSync } from 'node:fs'
import { resolve } from 'node:path'
import { target, type Target } from './app.ts'

export interface OwnServer {
  url: string
  data: string
  stop(): Promise<void>
}

/** TROPA_SERVER=new: новый сервер отдаёт прототип. Так видно, что ему подходят те же ответы. */
const chosen: Target | undefined = process.env['TROPA_SERVER'] === 'new' ? 'new' : undefined
const MAIN = { old: 'design/concepts/tropa/server/server.mjs', new: 'apps/server/src/main.ts' }

/**
 * Свой порт у каждого работника, а у старого и нового приложения разные: их можно проверять одновременно.
 * Запускаете две части прогона рядом: второй дайте TROPA_PORTS=30, чтобы порты не совпали.
 */
export const portFor = ({ workerIndex }: { workerIndex: number }): number =>
  (target === 'new' ? 8260 : 8160) + Number(process.env['TROPA_PORTS'] ?? 0) + workerIndex

interface StartOptions {
  which?: Target
  /** Не стирать данные прошлого запуска. */
  keep?: boolean
  env?: Record<string, string>
}
export async function startServer(
  port: number,
  { which = target, keep = false, env: more = {} }: StartOptions = {},
): Promise<OwnServer> {
  const data = resolve(`.work/data/e2e-${port}`)
  if (!keep) rmSync(data, { recursive: true, force: true })
  mkdirSync(data, { recursive: true })
  const server = chosen ?? which
  const site = server === 'new' && which === 'old' ? ['--site', 'design/concepts/tropa'] : []
  // Сильная программа отвечает каждый раз немного по-разному, поэтому в сценариях её нет.
  const env = { ...process.env, TROPA_KATAGO: 'off', TROPA_FOX: 'off', ...more }
  const child = spawn(process.execPath, [MAIN[server], String(port), '--data', data, ...site], { env })
  await new Promise<void>((ready, fail) => {
    let said = ''
    const hear = (chunk: Buffer) => {
      said += String(chunk)
      if (/localhost:/.test(said)) ready()
    }
    child.stdout.on('data', hear)
    child.stderr.on('data', hear)
    child.on('exit', (code) => fail(new Error(`Сервер не запустился (${code}): ${said}`)))
  })
  return { url: `http://localhost:${port}/`, data, stop: () => stop(child) }
}

const stop = (child: ChildProcess) =>
  new Promise<void>((done) => {
    if (child.exitCode !== null) return done()
    child.on('exit', () => done())
    child.kill()
  })
