// Аккаунт на своём сервере: node tests/capture/account.ts <old|new> [часть имени].
// Снимки лежат в .work/shots/account-old и account-new, сравнивает их tests/tools/compare.ts.
import { mkdirSync } from 'node:fs'
import type { Page } from '@playwright/test'
import { closeOgs, keepFonts, NOW, openBrowser, prepare } from '../support/browser.ts'
import { PLAYED } from '../support/matches.ts'
import { startServer } from '../support/server.ts'
import { SIZES } from '../support/sizes.ts'
import { progressAt } from '../support/states.ts'

const PASSWORD = 'тихий пруд 81'
const guest = { ...progressAt(24, 7, { skill: true }), games: PLAYED }
const HIDE = `header:has(nav), div:has(+ header nav), #nav, .brand, .plate { display: none !important }
body::before { display: none !important }`

const button = (page: Page, name: string) =>
  page.getByRole('main').getByRole('button', { name, exact: true }).click()
const register = async (page: Page, login: string) => {
  await page.getByRole('radio', { name: 'Регистрация' }).click()
  await page.getByLabel('Логин').fill(login)
  await page.getByLabel('Пароль', { exact: true }).fill(PASSWORD)
  await button(page, 'Создать аккаунт')
  await page.getByRole('heading', { name: login }).waitFor()
}
type Shoot = (name: string) => Promise<void>

/** Один человек проходит весь экран, по дороге его снимают. */
async function walk(page: Page, login: string, shoot: Shoot): Promise<void> {
  await page.getByRole('heading', { name: 'Вход в аккаунт' }).waitFor()
  await shoot('login')
  await button(page, 'Войти')
  await shoot('login-empty')
  await page.getByLabel('Логин').fill('nobody')
  await page.getByLabel('Пароль', { exact: true }).fill('не тот пароль')
  await button(page, 'Войти')
  await page.getByText('Логин или пароль не подходят.').waitFor()
  await shoot('login-wrong')
  await page.getByRole('radio', { name: 'Регистрация' }).click()
  await shoot('register')
  await register(page, login)
  await shoot('in')
  const settings = page.getByRole('tab', { name: 'Настройки' })
  if (await settings.count()) await settings.click()
  await button(page, 'Сменить пароль')
  await shoot('password')
  await button(page, 'Сменить')
  await shoot('password-empty')
  await button(page, 'Выйти на всех устройствах')
  await shoot('everywhere')
  await button(page, 'Удалить аккаунт')
  await shoot('remove')
  await page.evaluate(() => void (location.hash = 'me/games'))
  await page.getByRole('heading', { name: 'Партии', exact: true }).waitFor()
  await page.waitForLoadState('networkidle')
  await shoot('games')
  await page.getByRole('button', { name: 'Скопировать ссылку на партию' }).first().click()
  await page.getByText(/^Ссылка скопирована/).waitFor()
  await shoot('games-copied')
}

async function main(which: 'old' | 'new', filter: string): Promise<void> {
  const folder = `.work/shots/account-${which}`
  mkdirSync(folder, { recursive: true })
  const [browser, server] = await Promise.all([
    openBrowser(),
    startServer(which === 'old' ? 8191 : 8192, { which }),
  ])
  const failed: string[] = []
  const one = async ([width]: readonly [number, number]) => {
    const context = await browser.newContext({
      viewport: { width, height: 2600 },
      reducedMotion: 'reduce',
      permissions: ['clipboard-read', 'clipboard-write'],
    })
    await Promise.all([keepFonts(context), closeOgs(context)])
    const page = await context.newPage()
    page.on('pageerror', (error) => failed.push(`${width}: ${error.message}`))
    await page.clock.setFixedTime(NOW)
    await prepare(page, { state: guest, lang: 'ru', chance: 0.37 })
    await page.goto(`${server.url}#${which === 'new' ? 'me/login' : 'me'}`)
    await page.addStyleTag({ content: HIDE })
    await page.evaluate(() => document.fonts.ready)
    try {
      await walk(page, `walker-${width}`, async (name) => {
        await page.waitForTimeout(250)
        const path = `${folder}/${width}-${name}.png`
        await page.screenshot({ path, animations: 'disabled', caret: 'hide' })
      })
    } catch (error) {
      failed.push(`${width}: ${(error as Error).message.split('\n')[0]}`)
    }
    await context.close()
  }
  await Promise.all(SIZES.filter(([width]) => String(width).includes(filter)).map(one))
  await browser.close()
  await server.stop()
  console.log(`${which}: не вышло ${failed.length}\n${failed.join('\n')}`)
  process.exitCode = failed.length ? 1 : 0
}
const [which, filter = ''] = process.argv.slice(2)
await main(which === 'new' ? 'new' : 'old', filter)
