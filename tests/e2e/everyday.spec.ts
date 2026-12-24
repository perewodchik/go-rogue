// То, что касается всего приложения сразу: язык, движение, первый запуск, работа без сервера.
import type { Page } from '@playwright/test'
import { target } from '../support/app.ts'
import { closeOgs, keepFonts, prepare } from '../support/browser.ts'
import { expect, test } from '../support/fixtures.ts'
import { portFor, startServer } from '../support/server.ts'
import { progressAt } from '../support/states.ts'
import { Table } from '../support/table.ts'

const state = progressAt(9, 1)
/** Надписи, по которым виден чужой язык. Имена людей и портреты по-русски не считаем: их нет в списке. */
const HASHES = [
  ...['trail', 'book', 'drills', 'play', 'me', 'me/skills', 'me/studio', 'me/settings', 'me/login'],
  ...['play/friend', 'play/live'],
]
const openTable = async (page: Page) => {
  await page
    .getByRole('main')
    .getByRole('button', { name: /(Захват|Capture|吃子).*(Пройдено|Done|已完成)/ })
    .first()
    .click()
  await page.getByRole('main').getByRole('dialog').getByRole('button').first().click()
  const table = new Table(page)
  await expect(table.sheet).toBeVisible()
  return table
}

for (const lang of ['en', 'zh'])
  test(`Я-1 Я-3 на языке ${lang} по-русски ничего не осталось`, async ({ open }) => {
    const page = await open({ state, lang })
    for (const hash of HASHES) {
      await page.evaluate((hash) => void (location.hash = hash), hash)
      await expect(page).toHaveURL(new RegExp(`#${hash}`))
      await page.waitForTimeout(250)
      const text = await page.evaluate(() => document.body.innerText)
      expect([...new Set(text.match(/[^\n]*[а-яё]{2}[^\n]*/gi))], hash).toEqual(
        ['Русский'].filter((own) => text.includes(own)),
      )
    }
  })

test('О-8 О-11 язык меняют в настройках аккаунта, экран перерисован на том же адресе', async ({ open }) => {
  const page = await open({ state, hash: 'me/settings' })
  await expect(page.getByRole('navigation').getByRole('radio')).toHaveCount(0)
  await page.getByRole('main').getByRole('radio', { name: 'EN' }).click()
  await expect(page.getByRole('navigation').getByRole('button').first()).toHaveText('Trail')
  await expect(page).toHaveURL(/[#/]me\/settings$/)
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await page.getByRole('main').getByRole('radio', { name: '中文' }).click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN')
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN')
})

test('О-10 просили меньше движения: ничего не движется само', async ({ open }) => {
  const page = await open({ state })
  const moving = () =>
    page.evaluate(
      () =>
        document
          .getAnimations()
          .filter((one) => one.playState === 'running' && Number(one.effect?.getTiming().duration) > 50)
          .length,
    )
  for (const hash of ['trail', 'trail/market', 'book', 'me/studio', 'drills', 'play']) {
    await page.evaluate((hash) => void (location.hash = hash), hash)
    await page.waitForTimeout(900)
    expect(await moving(), hash).toBe(0)
  }
  await page.evaluate(() => void (location.hash = 'trail'))
  await openTable(page)
  await page.waitForTimeout(900)
  expect(await moving(), 'стол').toBe(0)
})

test('О-12 В-5 без сервера можно заниматься с первой сцены', async ({ open }) => {
  test.skip(target === 'old', 'находка 21: прототип без сервера показывал середину района')
  const page = await open({ state: null })
  const main = page.getByRole('main')
  await expect(main.getByRole('button', { name: /\. Следующий шаг$/ })).toHaveCount(1)
  await expect(main.getByRole('button', { name: /\. Пройдено$/ })).toHaveCount(0)
  await main.getByRole('button', { name: /\. Следующий шаг$/ }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Подойти' }).click()
  await expect(page.getByRole('button', { name: 'Пропустить' })).toBeVisible()
})

test('О-12 со своим сервером новичок начинает с первой сцены', async ({ page }, info) => {
  const server = await startServer(portFor(info))
  try {
    await keepFonts(page.context())
    await closeOgs(page.context())
    await prepare(page, { lang: 'ru' })
    await page.goto(server.url)
    const main = page.getByRole('main')
    await expect(main.getByRole('button', { name: /\. Следующий шаг$/ })).toHaveCount(1)
    await expect(main.getByRole('button', { name: /\. Пройдено$/ })).toHaveCount(0)
  } finally {
    await server.stop()
  }
})
