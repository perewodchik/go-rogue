// Свой сервер с пустой временной папкой данных: настоящие данные проверки не трогают.
import { type ChildProcess, fork } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { afterAll, beforeAll } from 'vitest'

const ROOT = resolve(import.meta.dirname, '../../..')
const PROTOTYPE = join(ROOT, 'design/concepts/tropa')

export class TestServer {
  readonly data = mkdtempSync(join(tmpdir(), 'tropa-test-'))
  readonly port = 20000 + Number(process.env['VITEST_POOL_ID'] ?? 0) * 500 + Math.floor(Math.random() * 500)
  readonly url = `http://127.0.0.1:${this.port}`
  private child: ChildProcess | null = null

  /** old: сервер прототипа, чтобы сверить ответы или подготовить его базу. */
  start(which: 'new' | 'old' = 'new', env: Record<string, string> = {}): Promise<void> {
    const file =
      which === 'new' ? join(ROOT, 'apps/server/src/main.ts') : join(PROTOTYPE, 'server/server.mjs')
    // Раздаём прототип: сборки приложения может ещё не быть, а у него есть и закрытые папки.
    const site = which === 'new' ? ['--site', PROTOTYPE] : []
    const child = fork(file, [String(this.port), '--data', this.data, ...site], {
      stdio: ['ignore', 'pipe', 'inherit', 'ipc'],
      execArgv: ['--disable-warning=ExperimentalWarning'],
      env: { ...process.env, TROPA_KATAGO: 'off', TROPA_FOX: 'off', ...env },
    })
    this.child = child
    return new Promise((ready, fail) => {
      child.stdout!.on('data', (text) => {
        if (String(text).includes('Тропа го')) ready()
      })
      child.on('exit', (code) => fail(new Error(`Сервер вышел: ${code}`)))
    })
  }

  stop(): Promise<void> {
    const { child } = this
    if (!child || child.exitCode !== null) return Promise.resolve()
    return new Promise((done) => {
      child.removeAllListeners('exit')
      child.on('exit', () => done())
      child.send('stop')
    })
  }
  clean(): void {
    rmSync(this.data, { recursive: true, force: true })
  }
}

/** Один сервер на файл проверок. */
export function useServer(): TestServer {
  const server = new TestServer()
  beforeAll(() => server.start())
  afterAll(async () => {
    await server.stop()
    server.clean()
  })
  return server
}
