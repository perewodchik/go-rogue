// Партия по ссылке: два игрока и зритель в разных окнах, свой сервер с пустой базой.
import { expect, test } from '@playwright/test'
import { target } from '../support/app.ts'
import { invite, sit, visitor } from '../support/friend.ts'
import { portFor, startServer, type OwnServer } from '../support/server.ts'
import { Table } from '../support/table.ts'

let server: OwnServer
test.beforeAll(async ({}, info) => {
  server = await startServer(portFor(info))
})
test.afterAll(() => server.stop())

test('Л-1 Л-3 Л-4 Л-5 Л-7 Л-8 Л-9 Л-10 партия по ссылке от приглашения до реванша', async ({ browser }) => {
  const host = await visitor(browser, `${server.url}#play/friend`)
  const link = await invite(host, 'Аня')
  const guest = await visitor(browser, link)
  await sit(guest, 'Боря')
  const [black, white] = [new Table(host), new Table(guest)]
  await expect(black.sheet.getByText('Ваш ход.')).toBeVisible()
  await expect(white.sheet.getByText('Аня за доской. Партия началась.')).toBeVisible()

  const watcher = await visitor(browser, link)
  await expect(new Table(watcher).sheet.getByText('Вы смотрите партию.')).toBeVisible()
  await expect(black.sheet.getByText('Смотрят: 1')).toBeVisible()

  for (const [table, other, point] of [
    [black, white, 'cc'],
    [white, black, 'gg'],
    [black, white, 'cg'],
    [white, black, 'gc'],
  ] as const) {
    await table.tap(point)
    await expect(other.sheet.getByText('Ваш ход.')).toBeVisible()
  }

  await white.button('Вернуть ход').click()
  await expect(black.sheet.getByText('Соперник просит вернуть ход.')).toBeVisible()
  await black.button('Не возвращать').click()
  await expect(white.sheet.getByText('Соперник не согласился вернуть ход.')).toBeVisible()

  await black.sheet.getByLabel('Реплика').fill('Привет')
  await black.button('Отправить').click()
  await expect(white.sheet.getByText('Привет')).toBeVisible()
  await expect(new Table(watcher).sheet.getByText('Привет')).toHaveCount(0)

  await black.button('Пас').click()
  await expect(white.button('Пас')).toBeEnabled()
  await white.button('Пас').click()
  await expect(black.button('Согласиться')).toBeVisible()
  await black.button('Согласиться').click()
  await white.button('Согласиться').click()
  await expect(white.sheet.getByRole('heading', { name: 'Победа' })).toBeVisible()
  await expect(black.sheet.getByRole('heading', { name: 'Не в этот раз' })).toBeVisible()

  await black.button('Ещё раз').click()
  await expect(white.sheet.getByText('Аня зовёт сыграть ещё раз.')).toBeVisible()
  await white.button('Сесть за доску').click()
  // Цвета поменялись. Сказать об этом словами может помешать «Аня снова за доской.»
  await expect(white.button('Пас')).toBeEnabled()
})

test('Л-5 сервер перезапустили посреди партии, она продолжилась', async ({ browser }) => {
  const host = await visitor(browser, `${server.url}#play/friend`)
  const guest = await visitor(browser, await invite(host, 'Аня'))
  await sit(guest, 'Боря')
  const [black, white] = [new Table(host), new Table(guest)]
  await expect(black.sheet.getByText('Ваш ход.')).toBeVisible()
  await black.tap('ee')
  await expect(white.sheet.getByText('Ваш ход.')).toBeVisible()
  const port = Number(new URL(server.url).port)
  await server.stop()
  server = await startServer(port, { keep: true })
  await expect(async () => {
    await white.tap('cc')
    await expect(black.sheet.getByText('Ваш ход.')).toBeVisible({ timeout: 2000 })
  }).toPass({ timeout: 25_000 })
})

test('Л-7 отмена приглашения и чужая ссылка', async ({ browser }) => {
  const host = await visitor(browser, `${server.url}#play/friend`)
  const link = await invite(host, 'Аня')
  await host.getByRole('button', { name: 'Отменить приглашение' }).click()
  await expect(host.getByRole('button', { name: 'Создать ссылку' })).toBeVisible()
  const guest = await visitor(browser, link)
  await expect(guest.getByRole('heading', { name: /Такой партии нет|Партии не было/ })).toBeVisible()
})

test('Л-2 Л-6 Л-11 Л-12 ссылка, список партий, часы и заголовок окна', async ({ browser }) => {
  const host = await visitor(browser, `${server.url}#play/friend`)
  await host.context().grantPermissions(['clipboard-read', 'clipboard-write'])
  await host.getByRole('radio', { name: '10 минут' }).click()
  const link = await invite(host, 'Аня')
  await host.getByRole('button', { name: 'Скопировать ссылку' }).click()
  await expect(host.getByRole('button', { name: 'Скопировано' })).toBeVisible()
  expect(await host.evaluate(() => navigator.clipboard.readText())).toBe(link)
  await expect(host.getByText(/Эту ссылку откроет только ваш компьютер|в одной сети Wi-Fi/)).toBeVisible()

  await host.reload()
  await expect(host.getByRole('button', { name: /Приглашение.*Ждёт соперника/ })).toBeVisible()
  const guest = await visitor(browser, link)
  await sit(guest, 'Боря')
  await expect(host.getByRole('button', { name: /Боря.*Ваш ход/ })).toBeVisible({ timeout: 9000 })
  await host.getByRole('button', { name: /Боря.*Ваш ход/ }).click()

  const [black, white] = [new Table(host), new Table(guest)]
  await expect(black.sheet.getByText('Ваш ход.')).toBeVisible()
  await expect(black.sheet.getByText('10:00')).toHaveCount(2)
  const title = await host.title()
  await host.evaluate(() => {
    Object.defineProperty(document, 'hidden', { get: () => true })
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await expect(host).toHaveTitle('● Ваш ход')
  await black.tap('cc')
  await expect(host).toHaveTitle(title)
  await expect(white.sheet.getByText('Ваш ход.')).toBeVisible()
  await expect(white.sheet.getByText('10:00')).toHaveCount(2) // часы стоят до второго хода
  await white.tap('gg')
  await expect(black.sheet.getByText('Ваш ход.')).toBeVisible()
  await expect(black.sheet.getByText(/^9:5\d$/)).toBeVisible()

  await black.button('Сдаться').click()
  await expect(black.sheet.getByText('Сдаться? Партия закончится сразу.')).toBeVisible()
  if (target === 'new') {
    await black.expectTwins('Играть дальше', 'Сдаться')
  }
  await black.button('Играть дальше').click()
  await black.button('Сдаться').click()
  await black.button('Сдаться').click()
  await expect(white.sheet.getByRole('heading', { name: 'Победа' })).toBeVisible()
  await white.button('Пролистать').click()
  await expect(guest.getByRole('slider')).toBeVisible()
})

test('Л-3 вход в аккаунт по дороге на партию возвращает к приглашению', async ({ browser }) => {
  const host = await visitor(browser, `${server.url}#play/friend`)
  const guest = await visitor(browser, await invite(host, 'Аня'))
  await new Table(guest).button('Войти').click()
  await guest.getByRole('radio', { name: 'Регистрация' }).click()
  await guest.getByLabel('Логин').fill('boris-one')
  await guest.getByLabel('Пароль', { exact: true }).fill('тихий пруд 81')
  await guest.getByRole('button', { name: 'Создать аккаунт', exact: true }).click()
  await expect(guest.getByText('Вы играете белыми')).toBeVisible()
  await expect(guest.getByLabel('Как вас называть')).toHaveCount(0)
  await new Table(guest).button('Сесть за доску').click()
  const white = new Table(guest)
  await expect(white.sheet.getByText('Ходит Аня.')).toBeVisible({ timeout: 9000 })
  await expect(new Table(host).sheet.getByText('С аккаунтом')).toBeVisible()
  await white.button('Отменить').click()
  await white.button('Отменить партию').click()
  await expect(new Table(host).sheet.getByRole('heading', { name: 'Партии не было' })).toBeVisible()
})

test('Л-5 связь пропала: об этом сказано', async ({ browser }) => {
  const host = await visitor(browser, `${server.url}#play/friend`)
  const guest = await visitor(browser, await invite(host, 'Аня'))
  await sit(guest, 'Боря')
  const black = new Table(host)
  await expect(black.sheet.getByText('Ваш ход.')).toBeVisible()
  await guest.context().close()
  await expect(black.sheet.getByText('Боря сейчас не за доской. Партия ждёт.')).toBeVisible({
    timeout: 15_000,
  })
  await expect(black.sheet.getByText('Не за доской', { exact: true })).toBeVisible()
  const port = Number(new URL(server.url).port)
  await server.stop()
  await expect(black.sheet.getByText('Связь пропала. Подключаюсь снова…')).toBeVisible({ timeout: 9000 })
  server = await startServer(port, { keep: true })
  await expect(black.sheet.getByText('Ваш ход.')).toBeVisible({ timeout: 15_000 })
})

test('на телефоне условия и кнопка помещаются на экран', async ({ browser }) => {
  const host = await visitor(browser, `${server.url}#play/friend`)
  for (const width of [402, 375, 320]) {
    await host.setViewportSize({ width, height: 812 })
    const make = host.getByRole('button', { name: 'Создать ссылку' })
    await expect(make).toBeVisible()
    if (process.env['TROPA_SNAP']) await host.screenshot({ path: `.work/snap/t-friend-${width}.png` })
    const wide = await host.getByRole('main').evaluate((el) => el.scrollWidth - el.clientWidth)
    expect(wide, 'вбок не выезжает').toBeLessThanOrEqual(0)
    const low = async () => {
      const { y, height } = (await make.boundingBox())!
      return y + height
    }
    if (width > 320) await expect.poll(low, 'кнопка над меню').toBeLessThanOrEqual(812 - 70)
  }
})
