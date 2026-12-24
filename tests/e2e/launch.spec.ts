// Три способа открыть приложение: готовая сборка с сервером, разработка, файл двойным щелчком.
import { spawn, type ChildProcess } from 'node:child_process'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { expect, test, type Page } from '@playwright/test'
import { openGame } from '../support/bot.ts'
import { FeedbackForm } from '../support/feedback.ts'
import { OPEN, stateWith } from '../support/matches.ts'
import { Table } from '../support/table.ts'

function start(port: number, args: string[]): Promise<ChildProcess> {
  const child = spawn(process.execPath, args, { env: { ...process.env, TROPA_PORT: String(port) } })
  return new Promise((ready, fail) => {
    const seen = (data: Buffer) => /localhost:/.test(String(data)) && ready(child)
    child.stdout.on('data', seen)
    child.on('exit', (code) => fail(new Error(`Сервер не запустился: ${code}`)))
  })
}

function collectErrors(page: Page) {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()))
  return errors
}

/** Соперник отвечает на ход: движок загрузился и думает. Возвращает число отдельных потоков. */
async function playMove(page: Page, address: string): Promise<number> {
  await page.addInitScript(
    (state) => localStorage.setItem('tropa.v1', state),
    JSON.stringify(stateWith(OPEN.nao1)),
  )
  await page.goto(`${address}#play`)
  await page.reload()
  await page.getByRole('button', { name: /Нао ждёт за доской/ }).click({ timeout: 5000 })
  const table = new Table(page)
  await expect(table.button('Пас')).toBeEnabled()
  await table.tap('hh')
  await expect
    .poll(async () => (await openGame(page, 'nao1'))?.log.length, { timeout: 15_000 })
    .toBe(OPEN.nao1.log.length + 2)
  return page.workers().length
}

test('готовая сборка со своим сервером, движок в отдельном потоке', async ({ page }) => {
  const server = await start(8151, ['apps/server/src/main.ts', '8151', '--data', '.work/data/launch'])
  const errors = collectErrors(page)
  try {
    await page.goto('http://localhost:8151/')
    await expect(page.getByText('Тропа го')).toBeVisible()
    await expect(page.locator('meta[name=tropa-server]')).toHaveCount(1)
    await page.goto('http://localhost:8151/?lang=zh')
    await expect(page.locator('html[lang=zh-CN]')).toBeVisible()
    expect(await playMove(page, 'http://localhost:8151/?lang=ru')).toBe(1)
    expect(errors).toEqual([])
  } finally {
    server.kill()
  }
})

test('В-6 страница открывается как файл, движок без потока', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto(pathToFileURL(resolve('apps/web/dist/file/index.html')).href)
  await expect(page.getByText('Тропа го')).toBeVisible()
  await expect(page.locator('meta[name=tropa-server]')).toHaveCount(0)
  await page.goto(pathToFileURL(resolve('apps/web/dist/file/index.html')).href + '?lang=en')
  await expect(page.getByText('Go Trail')).toBeVisible()
  const file = pathToFileURL(resolve('apps/web/dist/file/index.html')).href
  expect(await playMove(page, `${file}?lang=ru`)).toBe(0)
  expect(errors).toEqual([])
})

test('npm run dev: страница и сервер вместе', async ({ page }) => {
  test.slow() // один только запуск может занять до 30 секунд
  const dev = await start(8152, ['tests/tools/dev.mjs', '--port', '5182'])
  try {
    await expect(async () => {
      await page.goto('http://localhost:5182/')
      await expect(page.getByText('Тропа го')).toBeVisible({ timeout: 3000 })
    }).toPass({ timeout: 30_000 })
    expect(await playMove(page, 'http://localhost:5182/')).toBe(1)
    const info = await page.evaluate(() => fetch('/api/info').then((answer) => answer.json()))
    expect(info.app).toBe('tropa')
    await expect(page.locator('meta[name=tropa-server]')).toHaveCount(1)
  } finally {
    dev.kill()
  }
})

test('npm run ui: витрина открывается и показывает истории', async ({ page }) => {
  test.slow() // один только запуск может занять до 30 секунд
  const vite = ['node_modules/vite/bin/vite.js', '--config', 'apps/showcase/vite.config.ts', '--port', '5192']
  const ui = await start(8153, vite)
  try {
    await expect(async () => {
      await page.goto('http://localhost:5192/#Кнопки и поля')
      await expect(page.getByRole('heading', { name: 'Кнопки и поля' })).toBeVisible({ timeout: 3000 })
    }).toPass({ timeout: 30_000 })
  } finally {
    ui.kill()
  }
})

test('Ф-3 открытая как файл страница тоже снимает себя', async ({ page }) => {
  await page.goto(`${pathToFileURL(resolve('apps/web/dist/file/index.html')).href}?lang=ru#studio`)
  await page.getByRole('main').waitFor()
  await page.keyboard.press('F2')
  const feedback = new FeedbackForm(page)
  await feedback.shoot()
})
