// Партия на Fox. Сервер понарошку, см. support/fake-fox.ts: настоящий аккаунт проверяет человек.
import { expect, type Page, test } from '@playwright/test'
import { FakeFox, FOX_LOGIN } from '../support/fake-fox.ts'
import { visitor } from '../support/friend.ts'
import { type OwnServer, portFor, startServer } from '../support/server.ts'
import { Table } from '../support/table.ts'
import { GAME, HALLS } from '../../apps/server/src/fox/names.ts'

let fox: FakeFox
let server: OwnServer
test.beforeEach(async ({}, info) => {
  fox = await FakeFox.open()
  server = await startServer(portFor(info), { env: { TROPA_FOX: fox.address } })
})
test.afterEach(async () => {
  await server.stop()
  await fox.close()
})

const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name })

async function login(page: Page, password = FOX_LOGIN.password): Promise<void> {
  await page.getByLabel('Логин Fox').fill(FOX_LOGIN.name)
  await page.getByRole('textbox', { name: 'Пароль Fox' }).fill(password)
  await button(page, 'Войти в Fox').click()
}
/** Находит соперника и садится за доску. */
async function play(page: Page, match?: Parameters<FakeFox['startMatch']>[0]): Promise<Table> {
  await button(page, 'Найти соперника').click()
  await expect(page.getByText('Ищем соперника')).toBeVisible()
  await expect.poll(() => fox.last(HALLS.search)).toBeTruthy()
  fox.startMatch(match)
  const table = new Table(page)
  await expect(table.board).toBeVisible()
  return table
}

test('вход, залы, поиск, партия с подсчётом и запись в историю', async ({ browser }) => {
  const page = await visitor(browser, `${server.url}#play/fox`)
  await expect(page.getByRole('heading', { name: 'Прежде чем входить' })).toBeVisible()
  await login(page, 'nope')
  await expect(page.getByText('Логин или пароль не подходят.')).toBeVisible()
  await login(page)
  await expect(page.getByText('小狐')).toBeVisible()
  await expect(page.getByText('3 дан')).toBeVisible()

  await expect(page.getByText('Соперника выбирает Fox')).toBeVisible()

  await page.getByRole('radio', { name: '19×19' }).click()
  await page.getByRole('radio', { name: 'Обычная' }).click()
  await expect(page.getByText('5 мин, потом 3 × 30 с')).toBeVisible()
  await expect(page.getByText(/^6[\s\u00a0]?543 человека$/)).toBeVisible()
  await page.getByRole('radio', { name: 'Долгая' }).click()
  await button(page, 'Найти соперника').click()
  await expect(page.getByText('19×19, 20 мин, потом 3 × 60 с')).toBeVisible()
  await expect.poll(() => fox.last(HALLS.search)?.message.number(1)).toBe(101)
  await button(page, 'Отменить').click()
  await expect.poll(() => fox.last(HALLS.cancel)).toBeTruthy()
  await button(page, 'Найти соперника').click()
  await expect.poll(() => fox.seen.filter(({ id }) => id === HALLS.search).length).toBe(2)
  fox.giveUpSearch()
  await expect(page.getByText(/За минуту никого не нашлось/)).toBeVisible()

  await page.getByRole('radio', { name: '9×9', exact: true }).click()
  const table = await play(page)
  await expect(table.sheet.getByText('Ваш ход.')).toBeVisible()
  await expect(table.sheet.getByText('4 дан')).toBeVisible()
  await expect(table.sheet.getByText('Встретились впервые')).toBeVisible()
  await table.tap('ee')
  await expect(table.sheet.getByText('Ходит 围棋爱好者.')).toBeVisible()
  expect([1, 2].map((field) => fox.last(GAME.move)!.message.number(field))).toEqual([4, 4])
  fox.play(2, 2)
  await expect(table.sheet.getByText('Ваш ход.')).toBeVisible()
  fox.refuse.set(GAME.move, 7)
  await table.tap('gc')
  await expect(table.sheet.getByText('Fox не принял ход. Сходите ещё раз.')).toBeVisible()

  await table.button('Посчитать').click()
  await expect(table.sheet.getByText('Вы предложили посчитать. Ждём соперника.')).toBeVisible()
  fox.answerCount(false, 1)
  await expect(table.sheet.getByText('Соперник хочет играть дальше.')).toBeVisible()
  fox.askCount()
  await expect(table.sheet.getByText('Соперник предлагает закончить и посчитать очки.')).toBeVisible()
  await table.button('Посчитать').click()
  await expect(table.sheet.getByText('Fox считает очки…')).toBeVisible()
  fox.offerCount(45, 1)
  await expect(table.sheet.getByText('Fox посчитал: выигрывают чёрные. Согласны?')).toBeVisible()
  await table.button('Согласиться').click()
  await expect(table.sheet.getByText('Ждём согласия соперника.')).toBeVisible()
  fox.finish(1, 825, 1)
  await expect(table.sheet.getByRole('heading', { name: 'Победа' })).toBeVisible()
  await expect(table.sheet.getByText('Чёрные выиграли, разница 16,5')).toBeVisible()
  await table.button('Пролистать').click()
  await expect(page.getByRole('slider')).toBeVisible()
  const games = await page.evaluate(
    () => (JSON.parse(localStorage.getItem('tropa.v1')!) as { games: Record<string, unknown>[] }).games,
  )
  const id = 'fox-1790000000030042872'
  expect(games[0]).toMatchObject({ kind: 'fox', id, who: '围棋爱好者', won: true, n: 9, me: 'B' })
  expect(games.filter((game) => game['id'] === id)).toHaveLength(1)
})

test('обрыв, возвращение на вкладку, сдача и вход в другом месте', async ({ browser }) => {
  const page = await visitor(browser, `${server.url}#play/fox`)
  await login(page)
  const table = await play(page)
  await table.tap('ee')
  await expect(table.sheet.getByText('Ходит 围棋爱好者.')).toBeVisible()
  fox.playSilently(2, 2)
  fox.drop()
  await expect(table.sheet.getByText('Связь с Fox пропала. Подключаемся снова…')).toBeVisible()
  await expect(table.button('Пас')).toBeDisabled()
  await expect(table.sheet.getByText('Ваш ход.')).toBeVisible()
  expect(fox.logins).toBe(2)

  await page.reload()
  await expect(page.getByText('Партия идёт: 围棋爱好者')).toBeVisible()
  await button(page, 'Выйти').click()
  await expect(page.getByText(/Часы не остановятся/)).toBeVisible()
  await button(page, 'Остаться').click()
  await button(page, 'Вернуться за доску').click()
  await expect(table.sheet.getByText('Ваш ход.')).toBeVisible()
  await table.more(/^Сдаться/)
  await expect(table.sheet.getByText('Выйти из партии? Пока ходов мало, Fox её не засчитает.')).toBeVisible()
  await table.expectTwins('Играть дальше', 'Сдаться')
  await table.button('Сдаться').click()
  await expect(table.sheet.getByRole('heading', { name: 'Партия не засчитана' })).toBeVisible()
  await table.button('Искать ещё').click()
  await expect(page.getByText('Ищем соперника')).toBeVisible()
  await button(page, 'Отменить').click()

  await expect(button(page, 'Найти соперника')).toBeEnabled()
  fox.kick()
  await expect(page.getByText(/вошли с другого устройства/)).toBeVisible()
  await expect(button(page, `Войти как ${FOX_LOGIN.name}`)).toBeEnabled()
})

test('вход запоминается, регистрация открывается на сайте Fox', async ({ browser }) => {
  const page = await visitor(browser, `${server.url}#play/fox`)
  const register = page.getByRole('link', { name: 'Завести аккаунт на сайте Fox' })
  await expect(register).toHaveAttribute('href', 'https://account.foxwq.com/reg/foreign.html')
  await expect(page.getByLabel('Запомнить пароль')).toBeChecked()
  await login(page)
  await expect(page.getByText('3 дан')).toBeVisible()
  await button(page, 'Выйти').click()
  await page.reload()
  await button(page, `Войти как ${FOX_LOGIN.name}`).click()
  await expect(page.getByText('3 дан')).toBeVisible()

  await button(page, 'Выйти').click()
  await button(page, 'Забыть пароль и войти другим').click()
  await page.getByText('Запомнить пароль').click()
  await login(page)
  await expect(page.getByText('3 дан')).toBeVisible()
  await button(page, 'Выйти').click()
  await expect(page.getByLabel('Логин Fox')).toBeVisible()
})

test('ушли с вкладки: поиск прекращается', async ({ browser }) => {
  const page = await visitor(browser, `${server.url}#play/fox`)
  await login(page)
  await button(page, 'Найти соперника').click()
  await expect.poll(() => fox.last(HALLS.search)).toBeTruthy()
  await page.getByRole('tab', { name: 'С другом' }).click()
  await expect.poll(() => fox.last(HALLS.cancel)).toBeTruthy()
})

test('возврат хода и ничья: просит соперник, просим мы', async ({ browser }) => {
  const page = await visitor(browser, `${server.url}#play/fox`)
  await login(page)
  const table = await play(page)
  await expect(table.button('Вернуть')).toBeDisabled()
  await table.tap('ee')
  await expect(table.sheet.getByText('Ходит 围棋爱好者.')).toBeVisible()
  await table.button('Вернуть').click()
  await expect(table.sheet.getByText('Просьба вернуть ход отправлена.')).toBeVisible()
  fox.replyUndo(false)
  await expect(table.sheet.getByText('Соперник не согласился вернуть ход.')).toBeVisible()
  await table.button('Вернуть').click()
  await expect(table.sheet.getByText('Просьба вернуть ход отправлена.')).toBeVisible()
  fox.replyUndo(true)
  await expect(table.sheet.getByText('Ваш ход.')).toBeVisible()

  await table.tap('ee')
  await expect(table.sheet.getByText('Ходит 围棋爱好者.')).toBeVisible()
  fox.play(2, 2)
  await expect(table.sheet.getByText('Ваш ход.')).toBeVisible()
  fox.askUndo()
  await expect(table.sheet.getByText('Соперник просит вернуть ход.')).toBeVisible()
  await table.expectTwins('Играть дальше', 'Вернуть ход')
  await table.button('Вернуть ход').click()
  await expect(table.sheet.getByText('Ходит 围棋爱好者.')).toBeVisible()

  await table.more(/^Ничья/)
  await expect(table.sheet.getByText('Вы предложили ничью. Ждём соперника.')).toBeVisible()
  fox.replyDraw(false)
  await expect(table.sheet.getByText('Соперник не согласился на ничью.')).toBeVisible()
  fox.askDraw()
  await expect(table.sheet.getByText('Соперник предлагает ничью.')).toBeVisible()
  await table.button('Согласиться').click()
  await expect(table.sheet.getByRole('heading', { name: 'Ничья' })).toBeVisible()
})

test('свой камень ложится сразу, а если Fox не принял ход, снимается', async ({ browser }) => {
  const page = await visitor(browser, `${server.url}#play/fox`)
  await login(page)
  await page.getByRole('radio', { name: '9×9', exact: true }).click()
  const table = await play(page)
  await expect(table.sheet.getByText('Ваш ход.')).toBeVisible()
  /** Что диктор говорит о пункте после хода: метка уходит с него и возвращается. */
  const look = async (text: string) => {
    await table.board.press('ArrowRight')
    await table.board.press('ArrowLeft')
    return page.getByText(new RegExp(`^E5, ${text}$`)).count()
  }
  fox.refuse.set(GAME.move, 7)
  await table.tap('ee')
  await expect.poll(() => look('пусто')).toBe(1)
  await expect(table.sheet.getByText('Fox не принял ход. Сходите ещё раз.')).toBeVisible()
  // Ответа от Fox ещё нет, а камень уже стоит.
  fox.ignore.add(GAME.move)
  await table.tap('ee')
  expect(await look('чёрный камень')).toBe(1)
  await expect.poll(() => fox.seen.filter(({ id }) => id === GAME.move).length).toBe(2)
})
