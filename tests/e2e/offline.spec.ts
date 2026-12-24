// Без сети: приложение один раз открыли, и дальше оно запускается само.
import { expect, test } from '@playwright/test'
import { target } from '../support/app.ts'
import { closeOgs, prepare } from '../support/browser.ts'
import { portFor, startServer } from '../support/server.ts'

test.skip(target === 'old', 'прототип без сети не открывается')
test.use({ serviceWorkers: 'allow' })

test('Находки 27 и 28: сервер выключен, а приложение открывается, шрифты свои, урок идёт', async ({
  page,
}, info) => {
  const server = await startServer(portFor(info))
  const outside: string[] = []
  page.on('request', (request) => {
    if (/^https?:/.test(request.url()) && !request.url().startsWith(server.url)) outside.push(request.url())
  })
  try {
    await closeOgs(page.context())
    await prepare(page, { lang: 'ru' })
    await page.goto(server.url)
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => {}))
  } finally {
    await server.stop()
  }
  await page.goto(`${server.url}book/manual/net`)
  await expect(page.getByRole('main').getByRole('heading').first()).toBeVisible()
  await page.goto(server.url)
  const main = page.getByRole('main')
  await main.getByRole('button', { name: /Следующий шаг$/ }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Подойти' }).click()
  await expect(page.getByRole('button', { name: 'Пропустить' })).toBeVisible()
  const fonts = await page.evaluate(async () => {
    await document.fonts.ready
    return [...document.fonts].filter(({ status }) => status === 'loaded').map(({ family }) => family)
  })
  expect(new Set(fonts.map((name) => name.replaceAll('"', '')))).toEqual(new Set(['Nunito', 'Rubik']))
  expect(outside).toEqual([])
})
