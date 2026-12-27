// Партия через OGS. Сервер понарошку, см. support/fake-ogs.ts: настоящий аккаунт проверяет человек.
import type { Page } from '@playwright/test'
import { expect, test } from '../support/fixtures.ts'
import { keepFonts, prepare } from '../support/browser.ts'
import { FakeOgs, LOGGED } from '../support/fake-ogs.ts'
import { FakeOgsSite, OGS_LOGIN, OGS_SESSION } from '../support/fake-ogs-site.ts'
import { portFor, startServer } from '../support/server.ts'
import { Table } from '../support/table.ts'

async function enter(page: Page, site: string, isLogged = true): Promise<FakeOgs> {
  const ogs = new FakeOgs()
  await keepFonts(page.context())
  await ogs.attach(page.context())
  await prepare(page, { lang: 'ru' })
  if (isLogged)
    await page.addInitScript((kept) => {
      if (!localStorage.getItem('tropa.ogs')) localStorage.setItem('tropa.ogs', kept)
    }, JSON.stringify(LOGGED))
  await page.goto(`${site}#play/live`)
  return ogs
}
const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name })

test('Л-14 партия, возврат хода, подсчёт, история', async ({ page, site }) => {
  const ogs = await enter(page, site)
  await expect(page.getByRole('heading', { name: 'Ищут партию' })).toBeVisible()
  await expect(button(page, /Boris.*Ваш ход.*9×9/)).toBeVisible()
  await button(page, /Boris.*Ваш ход/).click()

  const table = new Table(page)
  await expect(table.sheet.getByText('Ваш ход.')).toBeVisible()
  await expect(table.sheet.getByText('на первый ход')).toBeVisible()
  await table.tap('ee')
  await expect(table.sheet.getByText('Ходит Boris.')).toBeVisible()
  expect(ogs.last('game/move')).toMatchObject({ game_id: 700, move: 'ee' })
  ogs.play(700, [2, 2])
  await expect(table.sheet.getByText('Ваш ход.')).toBeVisible()
  await table.tap('cc')
  await expect(table.sheet.getByText('Сюда нельзя. Выберите другое место.')).toBeVisible()
  await table.tap('gc')
  await expect(table.sheet.getByText('Ходит Boris.')).toBeVisible()

  await table.button('Вернуть').click()
  await expect(table.sheet.getByText('Просьба вернуть ход отправлена.')).toBeVisible()
  expect(ogs.last('game/undo/request')).toMatchObject({ game_id: 700, move_number: 3 })
  ogs.play(700, [6, 6])
  await expect(table.sheet.getByText('Ваш ход.')).toBeVisible()
  ogs.tell(700, 'undo_requested', { move_number: 4, requested_by: 88 })
  await expect(table.sheet.getByText('Соперник просит вернуть ход.')).toBeVisible()
  await table.button('Вернуть ход').click()
  await expect.poll(() => ogs.last('game/undo/accept')).toMatchObject({ move_number: 4 })
  ogs.change(700, { moves: ogs.games.get(700)!.data.moves.slice(0, 3) })
  ogs.tell(700, 'undo_accepted', 4)
  await expect(table.sheet.getByText('Ходит Boris.')).toBeVisible()

  ogs.play(700, [-1, -1])
  await expect(table.sheet.getByText('Boris пасует.')).toBeVisible()
  await table.pass()
  await expect.poll(() => ogs.last('game/move')).toMatchObject({ move: '..' })
  ogs.setPhase(700, 'stone removal')
  await expect(table.sheet.getByText(/Крестиком отмечены мёртвые камни/)).toBeVisible()
  await table.tap('cc')
  await expect.poll(() => ogs.last('game/removed_stones/set')).toMatchObject({ removed: true, stones: 'cc' })
  ogs.tell(700, 'removed_stones', { all_removed: 'cc' })
  await table.button('Согласиться').click()
  await expect(table.sheet.getByText('Ждём соперника.')).toBeVisible()
  expect(ogs.last('game/removed_stones/accept')).toMatchObject({ stones: 'cc' })
  ogs.finish(700, '74.5 points', 'black', 'cc')
  await expect(table.sheet.getByRole('heading', { name: 'Победа' })).toBeVisible()
  await expect(table.sheet.getByText('Чёрные выиграли, разница 74,5')).toBeVisible()

  await table.button('Пролистать').click()
  await expect(page.getByRole('slider')).toBeVisible()
  const game = await page.evaluate(
    () => (JSON.parse(localStorage.getItem('tropa.v1')!) as { games: Record<string, unknown>[] }).games[0],
  )
  expect(game).toMatchObject({ kind: 'ogs', id: 'ogs-700', ogs: 700, who: 'Boris', won: true, n: 9, me: 'B' })
})

test('Л-14 переписка: реплики без повторов, зрителей не слышно, своя уходит', async ({ page, site }) => {
  const ogs = await enter(page, site)
  await button(page, /Boris.*Ваш ход/).click()
  const table = new Table(page)
  await expect(table.button('Пас')).toBeEnabled()
  const say = (id: string, player: number, body: string) =>
    ogs.tell(700, 'chat', {
      channel: 'main',
      line: { chat_id: id, player_id: player, username: 'x', date: Date.now() / 1000, body },
    })
  say('1', 88, 'Привет')
  say('1', 88, 'Привет')
  say('2', 99, 'Ходи в угол')
  await expect(table.sheet.getByText('Привет')).toHaveCount(1)
  await expect(table.sheet.getByText('Ходи в угол')).toHaveCount(0)
  await table.sheet.getByLabel('Сообщение').fill('Удачи')
  await table.button('Отправить').click()
  await expect.poll(() => ogs.last('game/chat')).toMatchObject({ game_id: 700, type: 'main', body: 'Удачи' })
})

test('Л-14 партия с ботом: подсказок нет, вышли и вернулись', async ({ page, site }) => {
  const ogs = await enter(page, site)
  await button(page, /Spoon/).click()
  await button(page, 'Сыграть с ботом').click()
  await expect(page.getByText('Зовём Spoon')).toBeVisible()
  ogs.accept()
  const table = new Table(page)
  await expect(table.sheet.getByText('Ходит Boris.')).toBeVisible()
  await table.button('Ещё').click()
  await expect(page.getByText('Подсказок нет ни у кого').last()).toBeVisible()
  await table.button('Ещё').click()
  await button(page, 'Выйти').last().click()
  await button(page, /Boris.*Вернуться за доску/).click()
  await expect(table.sheet.getByText('Ходит Boris.')).toBeVisible()
})

test('Л-14 связь пропала и вернулась, ход дошёл, партию сдали', async ({ page, site }) => {
  const ogs = await enter(page, site)
  await button(page, /Boris.*Ваш ход/).click()
  const table = new Table(page)
  await expect(table.sheet.getByText('Ваш ход.')).toBeVisible()
  await ogs.cut()
  await expect(table.sheet.getByText('Связь пропала. Подключаюсь снова…')).toBeVisible()
  await table.tap('ee')
  await expect(table.sheet.getByText('Нет связи, ход не ушёл.')).toBeVisible()
  ogs.restore()
  await expect(table.sheet.getByText('Ваш ход.')).toBeVisible({ timeout: 20_000 })
  await table.more(/^Отменить партию/)
  await expect(table.sheet.getByText('Отменить партию? Пока это можно.')).toBeVisible()
  await table.expectTwins('Играть дальше', 'Отменить партию')
  await table.button('Играть дальше').click()
  await table.tap('ee')
  await expect(table.sheet.getByText('Ходит Boris.')).toBeVisible()
  ogs.play(700, [2, 2])
  await table.resign()
  await expect.poll(() => ogs.last('game/resign')).toBeTruthy()
  ogs.finish(700, 'Resignation', 'white')
  await expect(table.sheet.getByRole('heading', { name: 'Не в этот раз' })).toBeVisible()
  await expect(table.sheet.getByText('anya сдаётся')).toBeVisible()
  await table.button('Дальше').click()
  await expect(page.getByRole('heading', { name: 'Ищут партию' })).toBeVisible()
})

test('Л-15 чужая партия: список и просмотр', async ({ page, site }) => {
  const ogs = await enter(page, site, false)
  await expect(page.getByRole('heading', { name: 'Партия с живым человеком' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Сейчас играют сильные' })).toBeVisible()
  await expect(button(page, /Hoshino/)).toBeVisible()
  await expect(button(page, /Secret/)).toHaveCount(0)
  await button(page, /kata-fan.*moyo9/).click()
  const table = new Table(page)
  await expect(table.sheet.getByText('Вы смотрите партию.')).toBeVisible()
  await expect(table.sheet.getByRole('link', { name: 'Открыть на OGS' })).toHaveAttribute(
    'href',
    'https://online-go.com/game/502',
  )
  ogs.play(502, [2, 2])
  ogs.finish(502, 'Timeout', 'white')
  await expect(table.sheet.getByRole('heading', { name: 'Партия окончена' })).toBeVisible()
  await expect(table.sheet.getByText('Белые выиграли по времени')).toBeVisible()
  await table.button('Дальше').click()
  await expect(page.getByRole('heading', { name: 'Сейчас играют сильные' })).toBeVisible()
})

test('Л-14 вход логином и паролем, свои партии и выход', async ({ browser }, info) => {
  const ogs = new FakeOgs()
  const far = await FakeOgsSite.open((path) => ogs.answer(path))
  const server = await startServer(portFor(info), { env: { TROPA_OGS: far.address } })
  const context = await browser.newContext({ reducedMotion: 'reduce', locale: 'ru-RU' })
  try {
    await keepFonts(context)
    await ogs.attach(context)
    const page = await context.newPage()
    await prepare(page, { lang: 'ru' })
    await page.goto(`${server.url}#play/live`)
    await expect(page.getByText(/Client/)).toHaveCount(0)
    await expect(page.getByText(/Пароль уходит на OGS через наш сервер/)).toBeVisible()

    const password = page.getByRole('textbox', { name: 'Пароль OGS' })
    await button(page, 'Войти в OGS').click()
    await expect(page.getByLabel('Логин OGS')).toBeFocused()
    await page.getByLabel('Логин OGS').fill(OGS_LOGIN.name)
    await password.fill('nope')
    await button(page, 'Войти в OGS').click()
    await expect(page.getByText('Логин или пароль не подходят.')).toBeVisible()
    await password.fill(OGS_LOGIN.password)
    await page.keyboard.press('Enter')

    await expect(page.getByRole('heading', { name: 'Ищут партию' })).toBeVisible()
    await expect(button(page, /Boris.*Ваш ход.*9×9/)).toBeVisible()
    await expect(button(page, /^Создать$/)).toBeEnabled()
    // Соединение начали заново, уже от своего имени.
    await expect.poll(() => ogs.last('authenticate')).toMatchObject({ jwt: 'jwt-1' })
    const kept = await page.evaluate(() => JSON.stringify(localStorage) + document.cookie)
    for (const secret of [OGS_LOGIN.password, OGS_SESSION]) expect(kept).not.toContain(secret)

    await page.reload()
    await expect(button(page, /^Создать$/)).toBeEnabled()
    await button(page, 'Выйти').click()
    await expect(page.getByLabel('Логин OGS')).toBeVisible()
    await expect.poll(() => far.heard.at(-1)?.what).toBe('GET /api/v0/logout')

    // OGS закрыл вход сам: просим войти снова.
    await page.getByLabel('Логин OGS').fill(OGS_LOGIN.name)
    await password.fill(OGS_LOGIN.password)
    await page.keyboard.press('Enter')
    await expect(page.getByRole('heading', { name: 'Ищут партию' })).toBeVisible()
    far.isKept = false
    await page.reload()
    await expect(page.getByLabel('Логин OGS')).toBeVisible()
  } finally {
    await context.close()
    await server.stop()
    far.close()
  }
})

test('Л-14 прежний вход через приложение OGS работает, ключ продлевается', async ({ page, site }) => {
  const ogs = await enter(page, site)
  await expect(button(page, /^Создать$/)).toBeEnabled()
  await page.evaluate(
    (text) => localStorage.setItem('tropa.ogs', text),
    JSON.stringify({ ...LOGGED, till: 1 }),
  )
  await page.reload()
  await expect(button(page, /^Создать$/)).toBeEnabled()
  expect(ogs.asked).toContain('POST /oauth2/token/')
})
