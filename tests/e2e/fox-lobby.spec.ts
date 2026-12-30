// Вкладка «Fox»: поиск справа, свои партии сразу, чужие по нику или ссылке.
import { expect, test } from '@playwright/test'
import { FakeFox, FOX_LOGIN } from '../support/fake-fox.ts'
import { FakeFoxWeb } from '../support/fake-fox-web.ts'
import { visitor } from '../support/friend.ts'
import { portFor, startServer } from '../support/server.ts'
import { Table } from '../support/table.ts'

test('вошли: свои партии уже в списке, чужая открывается по ссылке', async ({ browser }, info) => {
  const [fox, web] = await Promise.all([FakeFox.open(), FakeFoxWeb.open()])
  const server = await startServer(portFor(info), {
    env: { TROPA_FOX: fox.address, TROPA_FOX_WEB: web.url },
  })
  const page = await visitor(browser, `${server.url}#play/fox`)
  const games = page.getByRole('region', { name: 'Законченные партии' })
  await expect(games.getByRole('heading', { name: 'Посмотреть партии' })).toBeVisible()
  await page.getByLabel('Логин Fox').fill(FOX_LOGIN.name)
  await page.getByRole('textbox', { name: 'Пароль Fox' }).fill(FOX_LOGIN.password)
  await page.getByRole('button', { name: 'Войти в Fox' }).click()

  await expect(games.getByRole('heading', { name: 'Мои партии' })).toBeVisible()
  const rows = games.getByRole('button', { name: /围棋爱好者/ })
  await expect(rows).toHaveCount(10)
  await expect(games.getByText(/^Последние 20: 13 побед, 7 поражений/)).toBeVisible()
  await expect(rows.first()).toContainText('Победа')
  await expect(rows.nth(1)).toContainText('Поражение')
  // Себя ищем по номеру аккаунта: ники недавних аккаунтов сайт Fox не находит.
  expect(web.heard.filter((url) => url.includes('personal_info'))).toEqual([])
  await games.getByRole('button', { name: 'Показать ещё' }).click()
  await expect(rows).toHaveCount(20)

  await games.getByRole('button', { name: 'Чужие партии' }).click()
  await games.getByLabel('Ник или ссылка на партию').fill('tester')
  await games.getByRole('button', { name: 'Показать', exact: true }).click()
  await games.getByRole('button', { name: 'Закрепить' }).click()
  await expect(games.getByRole('group', { name: 'Закреплённые игроки' }).getByRole('button')).toHaveText([
    '小狐',
  ])
  await games.getByLabel('Ник или ссылка на партию').fill('nobody')
  await games.getByRole('button', { name: 'Показать', exact: true }).click()
  await expect(games.getByText(/Такого ника на Fox нет.*попробуйте ссылку/)).toBeVisible()
  await games.getByLabel('Ник или ссылка на партию').fill('https://h5.foxwq.com/x.html?chessid=1130')
  await games.getByRole('button', { name: 'Показать', exact: true }).click()
  const { sheet } = new Table(page)
  await expect(sheet.getByText('Ход 0 из 3')).toBeVisible()
  await expect(sheet.getByText('Коми 7,5')).toBeVisible()
  await expect(sheet.getByRole('button', { name: 'Готово' })).toBeVisible()
  await server.stop()
  await Promise.all([fox.close(), web.close()])
})
