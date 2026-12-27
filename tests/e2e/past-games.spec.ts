// Законченные партии с Fox и OGS: поиск по нику, список, доска. Оба сайта понарошку.
import { keepFonts, prepare } from '../support/browser.ts'
import { FakeFoxWeb } from '../support/fake-fox-web.ts'
import { FakeOgs } from '../support/fake-ogs.ts'
import { expect, test } from '../support/fixtures.ts'
import { visitor } from '../support/friend.ts'
import { portFor, startServer } from '../support/server.ts'
import { Table } from '../support/table.ts'

test('Fox: список по нику без входа, партия на доске и обратно', async ({ browser }, info) => {
  const web = await FakeFoxWeb.open()
  const server = await startServer(portFor(info), { env: { TROPA_FOX: 'on', TROPA_FOX_WEB: web.url } })
  const page = await visitor(browser, `${server.url}#play/fox`)
  const nick = page.getByLabel('Ник или ссылка на партию')
  const rows = page.getByRole('button', { name: /围棋爱好者/ })
  await nick.fill('nobody')
  await page
    .getByRole('region', { name: 'Законченные партии' })
    .getByRole('button', { name: 'Показать', exact: true })
    .click()
  await expect(page.getByText('Такого ника на Fox нет')).toBeVisible()
  await nick.fill('tester')
  await nick.press('Enter')
  await expect(rows).toHaveCount(10)
  await expect(rows.first()).toContainText('разница 3,5')
  await expect(rows.first()).toContainText('9 дан про')
  await page.getByRole('button', { name: 'Показать ещё' }).click()
  await expect(rows).toHaveCount(20)

  await rows.first().click()
  const table = new Table(page)
  await expect(table.sheet.getByText('Ход 0 из 3')).toBeVisible()
  await expect(table.sheet.getByText('Коми 7,5')).toBeVisible()
  await table.button('К концу').click()
  await expect(table.sheet.getByText('Ход 3 из 3')).toBeVisible()
  await table.button('Готово').click()
  await expect(rows).toHaveCount(20)
  await server.stop()
  await web.close()
})

test('OGS: список по нику без входа и партия на доске', async ({ page, site }) => {
  const ogs = new FakeOgs()
  await keepFonts(page.context())
  await ogs.attach(page.context())
  await prepare(page, { lang: 'ru' })
  await page.goto(`${site}#play/live`)
  await page.getByLabel('Ник или ссылка на партию').fill('boris')
  await page
    .getByRole('region', { name: 'Законченные партии' })
    .getByRole('button', { name: 'Показать', exact: true })
    .click()
  const rows = page.getByRole('button', { name: /anya.*9×9/ })
  // Прямоугольную доску не показываем.
  await expect(rows).toHaveCount(2)
  await expect(rows.last()).toContainText('Партию отменили')
  await rows.first().click()
  const { sheet } = new Table(page)
  await expect(sheet.getByText('Ход 0 из 3')).toBeVisible()
  await expect(sheet.getByText('Чёрные выиграли, разница 3,5')).toBeVisible()
  await expect(sheet.getByRole('link', { name: 'Открыть на OGS' })).toHaveAttribute('href', /game\/901$/)
})
