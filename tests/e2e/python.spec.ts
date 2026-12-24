// start.cmd без Node отдаёт готовую сборку через Python. Та же команда здесь.
import { spawn } from 'node:child_process'
import { expect, test } from '../support/fixtures.ts'
import { closeOgs, keepFonts, prepare } from '../support/browser.ts'
import { openGame } from '../support/bot.ts'
import { OPEN, stateWith } from '../support/matches.ts'
import { Table } from '../support/table.ts'

test('В-5 В-6 готовая сборка через Python: занятия и движок работают, друга позвать нельзя', async ({
  page,
}) => {
  const python = process.platform === 'win32' ? 'python' : 'python3'
  const args = '-m http.server 8154 --bind 127.0.0.1 --directory apps/web/dist/site'.split(' ')
  const server = spawn(python, args, { stdio: 'ignore' })
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  try {
    await keepFonts(page.context())
    await closeOgs(page.context())
    await prepare(page, { lang: 'ru', state: stateWith(OPEN.nao1) })
    // Ждём сервер запросом: страница ошибки браузера сама бросает исключения.
    await expect(async () => {
      expect((await fetch('http://127.0.0.1:8154/')).ok).toBe(true)
    }).toPass({ timeout: 15_000 })
    await page.goto('http://127.0.0.1:8154/#play/friend')
    await expect(page.getByRole('main')).toContainText('start.cmd')
    await page.goto('http://127.0.0.1:8154/#play')
    await page.getByRole('button', { name: /Нао ждёт за доской/ }).click()
    const table = new Table(page)
    await expect(table.button('Пас')).toBeEnabled()
    await table.tap('hh')
    await expect
      .poll(async () => (await openGame(page, 'nao1'))?.log.length, { timeout: 15_000 })
      .toBe(OPEN.nao1.log.length + 2)
    expect(errors).toEqual([])
  } finally {
    server.kill()
  }
})
