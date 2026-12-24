import { existsSync } from 'node:fs'
import { defineConfig } from '@playwright/test'

// Браузеры не скачиваем: берём установленный Edge, а где его нет, установленный Chrome.
const EDGE = [
  '/Applications/Microsoft Edge.app',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/microsoft-edge',
]
export const channel = EDGE.some((path) => existsSync(path)) ? 'msedge' : 'chrome'

export default defineConfig({
  testDir: 'tests/e2e',
  outputDir: '.work/test-results',
  fullyParallel: true,
  workers: 4,
  timeout: 30_000,
  reporter: [['list']],
  use: { channel, locale: 'ru-RU', trace: 'retain-on-failure', serviceWorkers: 'block' },
})
