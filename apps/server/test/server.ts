// Свой сервер с пустой временной папкой данных: настоящие данные проверки не трогают.
import { type ChildProcess, fork } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { afterAll, beforeAll } from 'vitest'

const ROOT = resolve(import.meta.dirname, '../../..')
const MAIN = join(ROOT, 'apps/server/src/main.ts')

/** Сборки может ещё не быть, поэтому раздаём маленькую страницу. Файл рядом с ней закрыт. */
function writeSite(folder: string): string {
  const site = join(folder, 'site')
  mkdirSync(join(site, 'assets'), { recursive: true })
  mkdirSync(join(site, '.git'))
  writeFileSync(join(site, 'index.html'), '<head></head>')
  writeFileSync(join(site, 'assets/app.js'), '1')
  writeFileSync(join(site, 'start.cmd'), 'rem')
  writeFileSync(join(site, '.git/config.js'), '1')
  writeFileSync(join(folder, 'secret.js'), '1')
  return site
}

export class TestServer {
  readonly data = mkdtempSync(join(tmpdir(), 'tropa-test-'))
  private readonly outside = mkdtempSync(join(tmpdir(), 'tropa-site-'))
  private readonly site = writeSite(this.outside)
  readonly port = 20000 + Number(process.env['VITEST_POOL_ID'] ?? 0) * 500 + Math.floor(Math.random() * 500)
  readonly url = `http://127.0.0.1:${this.port}`
  private child: ChildProcess | null = null

  start(env: Record<string, string> = {}): Promise<void> {
    const child = fork(MAIN, [String(this.port), '--data', this.data, '--site', this.site], {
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
    for (const folder of [this.data, this.outside]) rmSync(folder, { recursive: true, force: true })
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
