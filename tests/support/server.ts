// Свой сервер с пустой базой в .work: настоящие данные не участвуют.
import { spawn, type ChildProcess } from 'node:child_process'
import { mkdirSync, rmSync } from 'node:fs'
import { resolve } from 'node:path'

export interface OwnServer {
  url: string
  data: string
  stop(): Promise<void>
}

/**
 * Свой порт у каждого работника.
 * Запускаете две части прогона рядом: второй дайте TROPA_PORTS=30, чтобы порты не совпали.
 */
export const portFor = ({ workerIndex }: { workerIndex: number }): number =>
  8260 + Number(process.env['TROPA_PORTS'] ?? 0) + workerIndex

interface StartOptions {
  /** Не стирать данные прошлого запуска. */
  keep?: boolean
  env?: Record<string, string>
}
export async function startServer(
  port: number,
  { keep = false, env: more = {} }: StartOptions = {},
): Promise<OwnServer> {
  const data = resolve(`.work/data/e2e-${port}`)
  if (!keep) rmSync(data, { recursive: true, force: true })
  mkdirSync(data, { recursive: true })
  // Сильная программа отвечает каждый раз немного по-разному, поэтому в сценариях её нет.
  const env = { ...process.env, TROPA_KATAGO: 'off', TROPA_FOX: 'off', ...more }
  const child = spawn(process.execPath, ['apps/server/src/main.ts', String(port), '--data', data], { env })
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
