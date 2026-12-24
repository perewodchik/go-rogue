// Партия через OGS. Сервер понарошку, см. support/fake-ogs.ts: настоящий аккаунт проверяет человек.
import type { Page } from '@playwright/test'
import { expect, test } from '../support/fixtures.ts'
import { keepFonts, prepare } from '../support/browser.ts'
import { FakeOgs, LOGGED } from '../support/fake-ogs.ts'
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

test('Л-14 поиск соперника, партия, возврат хода, подсчёт, история', async ({ page, site }) => {
  const ogs = await enter(page, site)
  await expect(page.getByRole('heading', { name: 'Быстрая партия' })).toBeVisible()
  await expect(button(page, /Boris, 9×9.*Ваш ход/)).toBeVisible()
  await button(page, 'Найти соперника').click()
  await expect(page.getByText('Ищем соперника')).toBeVisible()
  expect(ogs.last('automatch/find_match')).toMatchObject({
    size_speed_options: [{ size: '9x9', speed: 'rapid', system: 'fischer' }],
    lower_rank_diff: 4,
    upper_rank_diff: 4,
  })
  await button(page, 'Отменить').click()
  await expect.poll(() => ogs.last('automatch/cancel')).toBeTruthy()
  await button(page, 'Найти соперника').click()
  await expect(page.getByText('Ищем соперника')).toBeVisible()
  ogs.startMatch()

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

  await table.button('Вернуть ход').click()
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
  await table.button('Пас').click()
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

  await table.button('Пролистать партию').click()
  await expect(page.getByRole('slider')).toBeVisible()
  const game = await page.evaluate(
    () => (JSON.parse(localStorage.getItem('tropa.v1')!) as { games: Record<string, unknown>[] }).games[0],
  )
  expect(game).toMatchObject({ kind: 'ogs', id: 'ogs-700', ogs: 700, who: 'Boris', won: true, n: 9, me: 'B' })
})

test('Л-14 вызов по нику и боты', async ({ page, site }) => {
  const ogs = await enter(page, site)
  await expect(button(page, 'Найти соперника')).toBeEnabled()
  await expect(button(page, /Spoon/)).toBeVisible()
  await expect(button(page, /only19/)).toHaveCount(0)
  await page.getByLabel('Позвать по нику OGS').fill('nobody')
  await button(page, 'Позвать').click()
  await expect(page.getByText('Такого ника на OGS нет')).toBeVisible()
  await page.getByLabel('Позвать по нику OGS').fill('boris')
  await page.keyboard.press('Enter')
  await expect(page.getByText('Зовём boris')).toBeVisible()
  await expect.poll(() => ogs.last('challenge/keepalive')).toMatchObject({ challenge_id: 31, game_id: 800 })
  ogs.decline('Busy now')
  await expect(page.getByText('Busy now')).toBeVisible()
  await button(page, /Spoon/).click()
  await expect(page.getByText('Зовём Spoon')).toBeVisible()
  ogs.accept()
  const table = new Table(page)
  await expect(table.sheet.getByText('Ходит Boris.')).toBeVisible()
  await expect(page.getByText('Подсказок нет ни у кого')).toBeVisible()
  await button(page, 'Выйти').last().click()
  await expect(button(page, /Партия идёт: Boris/)).toBeVisible()
})

test('Л-14 связь пропала и вернулась, ход дошёл, партию сдали', async ({ page, site }) => {
  const ogs = await enter(page, site)
  await button(page, /Boris, 9×9/).click()
  const table = new Table(page)
  await expect(table.sheet.getByText('Ваш ход.')).toBeVisible()
  await ogs.cut()
  await expect(table.sheet.getByText('Связь пропала. Подключаюсь снова…')).toBeVisible()
  await table.tap('ee')
  await expect(table.sheet.getByText('Нет связи, ход не ушёл.')).toBeVisible()
  ogs.restore()
  await expect(table.sheet.getByText('Ваш ход.')).toBeVisible({ timeout: 20_000 })
  await table.button('Отменить партию').click()
  await expect(table.sheet.getByText('Отменить партию? Пока это можно.')).toBeVisible()
  await table.expectTwins('Играть дальше', 'Отменить')
  await table.button('Играть дальше').click()
  await table.tap('ee')
  await expect(table.sheet.getByText('Ходит Boris.')).toBeVisible()
  ogs.play(700, [2, 2])
  await table.button('Сдаться').click()
  await table.button('Сдаться').click()
  await expect.poll(() => ogs.last('game/resign')).toBeTruthy()
  ogs.finish(700, 'Resignation', 'white')
  await expect(table.sheet.getByRole('heading', { name: 'Не в этот раз' })).toBeVisible()
  await expect(table.sheet.getByText('anya сдаётся')).toBeVisible()
  await table.button('Дальше').click()
  await expect(page.getByRole('heading', { name: 'Быстрая партия' })).toBeVisible()
})

test('Л-15 чужая партия: живая доска в списке и просмотр', async ({ page, site }) => {
  const ogs = await enter(page, site, false)
  await expect(page.getByRole('heading', { name: 'Партия с живым человеком' })).toBeVisible()
  await expect(page.getByText('Можно зайти и посмотреть')).toBeVisible()
  await expect(button(page, /Hoshino/)).toBeVisible()
  await expect(button(page, /Secret/)).toHaveCount(0)
  await button(page, 'Смотреть партию: kata-fan и moyo9').click()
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
  await expect(page.getByRole('heading', { name: 'Сейчас играют' })).toBeVisible()
})

test('Л-14 вход: код приложения, уход на OGS и возвращение', async ({ page, site }) => {
  const ogs = await enter(page, site, false)
  await page.getByLabel('Вставьте сюда Client id, он не секретный').fill('my-code')
  await button(page, 'Дальше').click()
  const sent = page.waitForRequest(/oauth2\/authorize/)
  await button(page, 'Войти через OGS').click()
  const query = new URL((await sent).url()).searchParams
  expect(query.get('client_id')).toBe('my-code')
  expect(query.get('code_challenge_method')).toBe('S256')
  await page.goto(`${site}?code=abc&state=${encodeURIComponent(query.get('state')!)}`)
  await expect(page.getByRole('heading', { name: 'Быстрая партия' })).toBeVisible()
  await expect(page).toHaveURL(/#play\/live$/)
  expect(ogs.asked).toContain('POST /oauth2/token/')
  await button(page, 'Выйти').click()
  await expect(button(page, 'Войти через OGS')).toBeVisible()

  await page.goto(`${site}?code=abc&state=foreign`)
  await expect(page.getByText('Вход начали в другом окне. Попробуйте ещё раз.')).toBeVisible()
})
