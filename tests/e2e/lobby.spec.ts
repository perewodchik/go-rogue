// Новая главная страница «Партии» в «Разработке»: свой сервер с пустой базой.
import { expect, type Page, test } from '@playwright/test'
import { visitor } from '../support/friend.ts'
import { boxOf } from '../support/phone.ts'
import { type OwnServer, portFor, startServer } from '../support/server.ts'
import { Table } from '../support/table.ts'

let server: OwnServer
test.beforeAll(async ({}, info) => {
  server = await startServer(portFor(info))
})
test.afterAll(() => server.stop())

const open = async (page: Page, mode = '') => {
  await page.goto(`${server.url}?debug=1#dev/play${mode && `/${mode}`}`)
  await expect(page.getByRole('tab', { name: /^С другом/ })).toBeVisible()
}

test('ссылка другу: правила и день на ход доходят до стола, партия видна в «Продолжить»', async ({
  browser,
}) => {
  const host = await visitor(browser, server.url)
  await open(host, 'friend')
  await host.getByRole('radio', { name: 'Чёрные' }).click()
  await host.getByRole('radio', { name: 'Китайские' }).click()
  await expect(host.getByRole('group', { name: 'Коми' })).toContainText('7,5')
  await host.getByRole('radio', { name: 'Японские' }).click()
  await expect(host.getByRole('group', { name: 'Коми' })).toContainText('6,5')
  await host.getByLabel('Имя').fill('Аня')
  await host.getByRole('button', { name: 'Создать ссылку' }).click()
  await expect(host.getByText('Ждём друга')).toBeVisible()
  await expect(host.getByText('Японские правила')).toBeVisible()
  await expect(host.getByText('День на ход')).toBeVisible()

  const guest = await visitor(browser, (await host.getByText(/[#/]g\//).innerText()).trim())
  await guest.getByLabel('Как вас называть').fill('Боря')
  await new Table(guest).button('Сесть за доску').click()
  await expect(new Table(host).button('Пас')).toBeEnabled()

  await open(host)
  const row = host.getByRole('region', { name: 'Продолжить' }).getByRole('button', { name: /Боря/ })
  await expect(row).toContainText('Ваш ход, осталось 23 ч')
  await row.click()
  await expect(new Table(host).button('Пас')).toBeEnabled()
})

test('соперник с тропы: условия помнятся, партия начинается', async ({ browser }) => {
  const page = await visitor(browser, server.url)
  await open(page)
  await page.getByRole('radio', { name: '13×13' }).click()
  await page.getByRole('radio', { name: 'Китайские' }).click()
  await expect(page.getByRole('radio', { name: 'Китайские' })).toBeChecked()
  await page.reload()
  await expect(page.getByRole('radio', { name: '13×13' })).toBeChecked()
  await expect(page.getByRole('radio', { name: 'Китайские' })).toBeChecked()
  await page.getByRole('radio', { name: 'Японские' }).click()
  await page.getByRole('radio', { name: '9×9' }).click()
  await page.getByRole('button', { name: 'Сесть за доску' }).click()
  await new Table(page).button('Пас').click()
  await expect(page.locator('[data-stage]')).toBeVisible()
})

const SIZES = [
  [320, 568],
  [390, 844],
  [820, 1180],
  [1366, 768],
  [1920, 1080],
] as const
for (const [width, height] of SIZES)
  test(`${width}×${height}: ничего не обрезано и страница не ездит вбок`, async ({ browser }) => {
    const page = await visitor(browser, server.url)
    await page.setViewportSize({ width, height })
    for (const mode of ['bots', 'friend']) {
      await open(page, mode)
      const main = page.getByRole('main')
      expect(await main.evaluate((node) => node.scrollWidth - node.clientWidth)).toBeLessThanOrEqual(0)
      const cut = await main
        .locator('[role=radio], [role=tab], output')
        .evaluateAll((all) =>
          all.filter((it) => it.scrollWidth > it.clientWidth + 1).map((it) => it.textContent),
        )
      expect(cut).toEqual([])
      const start = main.getByRole('button', { name: /Сесть за доску|Создать ссылку/ })
      await start.scrollIntoViewIfNeeded()
      const { x, width: wide } = await boxOf(start)
      expect(x + wide).toBeLessThanOrEqual(width)
    }
  })
