// Новая страница OGS из «Разработки»: заявки людей, своя заявка и боты с настройками.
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
    await page.addInitScript((kept) => localStorage.setItem('tropa.ogs', kept), JSON.stringify(LOGGED))
  await page.goto(`${site}?debug=1#dev/play/ogs`)
  return ogs
}
const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name })
const pick = (page: Page, name: string | RegExp) => page.getByRole('radio', { name }).click()

const panel = (page: Page, name: string) => page.getByRole('region', { name })

test('видно, кто ищет партию, и можно согласиться', async ({ page, site }) => {
  const ogs = await enter(page, site)
  const offers = panel(page, 'Ищут партию')
  await expect(offers.getByRole('button', { name: /Kohai.*3 мин \+ 10 с/ })).toBeVisible()
  await expect(offers.getByRole('button', { name: /Slowpoke.*19×19.*1 день на ход/ })).toBeVisible()
  // Кто не по силе, командные и неквадратные партии не показаны.
  for (const name of [/Sensei/, /Team/, /Wide/]) await expect(button(page, name)).toHaveCount(0)
  await button(page, /Kohai/).click()
  // Чёрными играет автор заявки.
  const offer = panel(page, 'Заявка')
  await expect(offer.getByText('Белые', { exact: true })).toBeVisible()
  await expect(offer.getByText('Китайские')).toBeVisible()
  for (const fact of [/Коми\s*7,5/, /Рейтинг\s*Да/])
    await expect(offer.locator('dl > div').filter({ hasText: fact })).toBeVisible()
  await offer.getByRole('button', { name: 'Сыграть' }).click()
  await expect(new Table(page).sheet.getByText('Ваш ход.')).toBeVisible()
  expect(ogs.asked).toContain('POST /api/v1/challenges/61/accept/')
})

test('заявку забрали, пока на неё смотрели: сыграть уже нельзя', async ({ page, site }) => {
  const ogs = await enter(page, site)
  await button(page, /Kohai/).click()
  ogs.say('seekgraph/global', [{ challenge_id: 61, delete: 1 }])
  await expect(page.getByText('Эту партию уже забрали.')).toBeVisible()
  await expect(button(page, 'Сыграть')).toBeDisabled()
})

test('своя заявка со своими условиями, отмена и начало партии', async ({ page, site }) => {
  const ogs = await enter(page, site)
  const own = panel(page, 'Своя заявка')
  await own.getByLabel('Название').fill('Вечерняя')
  await pick(page, '13×13')
  await pick(page, 'Чёрные')
  await pick(page, 'Китайские')
  await expect(own.getByRole('group', { name: 'Коми' })).toContainText('7,5')
  await own.getByRole('group', { name: 'Коми' }).getByRole('button', { name: 'Меньше' }).click()
  await own.getByRole('button', { name: 'Создать' }).click()
  await expect(page.getByText('Ждём соперника')).toBeVisible()
  expect(ogs.sent).toMatchObject({
    challenger_color: 'black',
    min_ranking: 17,
    max_ranking: 26,
    game: { name: 'Вечерняя', width: 13, rules: 'chinese', komi_auto: 'custom', komi: 6.5, ranked: false },
  })
  await expect.poll(() => ogs.last('challenge/keepalive')).toMatchObject({ challenge_id: 31, game_id: 800 })
  await button(page, 'Отменить').click()
  await expect.poll(() => ogs.asked).toContain('DELETE /api/v1/me/challenges/31/')

  // По дню на ход ждать не надо: заявка висит сама.
  await pick(page, 'День')
  await own.getByRole('button', { name: 'Создать' }).click()
  await expect(page.getByText('Заявка создана, ждать не нужно')).toBeVisible()
  expect(ogs.sent).toMatchObject({
    game: { time_control_parameters: { system: 'simple', per_move: 86_400 } },
  })

  // Условия помнятся.
  await page.reload()
  await expect(page.getByRole('radio', { name: '13×13' })).toBeChecked()
  await expect(own.getByLabel('Название')).toHaveValue('Вечерняя')
})

test('вызов по нику: сначала видно, кого зовём, и только потом зовём', async ({ page, site }) => {
  const ogs = await enter(page, site)
  await button(page, 'Позвать по нику').click()
  const call = panel(page, 'Вызов по нику')
  await expect(button(page, 'Сначала найдите игрока')).toBeDisabled()
  await call.getByLabel('Ник на OGS').fill('nobody')
  await call.getByRole('button', { name: 'Найти' }).click()
  await expect(page.getByText('Такого ника на OGS нет.')).toBeVisible()
  await call.getByLabel('Ник на OGS').fill('boris')
  await call.getByLabel('Ник на OGS').press('Enter')
  await call.getByRole('button', { name: 'Позвать Boris' }).click()
  await expect(page.getByText('Зовём Boris')).toBeVisible()
  expect(ogs.asked).toContain('POST /api/v1/players/88/challenge/')
  expect(ogs.sent).toMatchObject({ min_ranking: -1000, game: { name: 'Tropa' } })
  ogs.accept()
  await expect(new Table(page).sheet.getByText('Ходит Boris.')).toBeVisible()
})

test('бот: только то, на что он согласен, и понятный отказ', async ({ page, site }) => {
  const ogs = await enter(page, site)
  const bots = panel(page, 'Боты')
  await expect(bots.getByRole('button')).toHaveCount(4)
  await bots.getByRole('button', { name: /only19/ }).click()
  await expect(page.getByRole('radio', { name: '9×9', exact: true })).toBeDisabled()
  await expect(page.getByRole('radio', { name: '19×19', exact: true })).toBeChecked()
  await expect(page.getByRole('radio', { name: 'День' })).toBeDisabled()
  await bots.getByRole('button', { name: /Spoon/ }).click()
  await expect(page.getByRole('radio', { name: '9×9', exact: true })).toBeChecked()
  await page.getByRole('group', { name: 'Фора' }).getByRole('button', { name: 'Меньше' }).click()
  await page.getByText('На рейтинг').click()
  // Бот берёт не больше двух минут на старт, хотя обычно предлагаем три.
  await expect(page.getByText('Часы: 2 мин + 10 с')).toBeVisible()
  await button(page, 'Сыграть с ботом').click()
  await expect(page.getByText('Зовём Spoon')).toBeVisible()
  expect(ogs.asked).toContain('POST /api/v1/players/903/challenge/')
  expect(ogs.sent).toMatchObject({
    game: { width: 9, handicap: -1, ranked: true, time_control_parameters: { initial_time: 120 } },
  })
  ogs.decline('Too many games', 'too_many_live_games')
  await expect(page.getByText(/Бот сейчас занят/)).toBeVisible()
  await button(page, 'Сыграть с ботом').click()
  await expect(page.getByText('Зовём Spoon')).toBeVisible()
  ogs.accept()
  await expect(new Table(page).sheet.getByText('Ходит Boris.')).toBeVisible()
})

test('свои партии видны сразу, чужие по нику или ссылке', async ({ page, site }) => {
  await enter(page, site)
  const games = panel(page, 'Законченные партии')
  await expect(games.getByRole('heading', { name: 'Мои партии' })).toBeVisible()
  await expect(games.getByRole('button', { name: /Boris.*Победа.*разница 3,5/ })).toBeVisible()
  await expect(games.getByRole('button', { name: /Boris.*Без победителя/ })).toBeVisible()
  await games.getByRole('button', { name: 'Чужие партии' }).click()
  const field = games.getByLabel('Ник или ссылка на партию')
  await field.fill('boris')
  await field.press('Enter')
  await expect(games.getByRole('heading', { name: 'Партии: Boris' })).toBeVisible()
  await expect(games.getByRole('button', { name: /anya.*Поражение/ })).toBeVisible()
  await field.fill('https://online-go.com/player/88')
  await field.press('Enter')
  await expect(page.getByText('В этой ссылке нет партии.')).toBeVisible()
  await field.fill('https://online-go.com/game/901')
  await field.press('Enter')
  await expect(new Table(page).sheet.getByText('Ход 0 из 3')).toBeVisible()
})

test('гость видит заявки, но играть может только после входа', async ({ page, site }) => {
  await enter(page, site, false)
  await expect(button(page, /Sensei/)).toBeVisible()
  await button(page, /Kohai/).click()
  await expect(page.getByRole('heading', { name: 'Партия с живым человеком' })).toBeVisible()
  await expect(button(page, 'Сыграть')).toHaveCount(0)
})

test('телефон: условия в листе снизу, ожидание сворачивается в полоску', async ({ page, site }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const ogs = await enter(page, site)
  const sheet = page.getByRole('dialog', { name: 'Условия партии' })
  const address = page.url()
  await button(page, /Kohai/).click()
  await expect(sheet.getByRole('button', { name: 'Сыграть' })).toBeInViewport()
  // «Назад» закрывает лист, а страница остаётся.
  await page.goBack()
  await expect(sheet).toBeHidden()
  expect(page.url()).toBe(address)

  await button(page, 'Позвать по нику').click()
  await sheet.getByLabel('Ник на OGS').fill('boris')
  await sheet.getByRole('button', { name: 'Найти' }).click()
  await expect(sheet.getByRole('button', { name: 'Позвать Boris' })).toBeInViewport()
  await page.mouse.click(195, 8)
  await expect(sheet).toBeHidden()
  // Найденный игрок не забыт.
  await button(page, 'Позвать по нику').click()
  await sheet.getByRole('button', { name: 'Позвать Boris' }).click()
  await expect(sheet.getByText('Зовём Boris')).toBeVisible()
  await sheet.getByRole('button', { name: 'Закрыть' }).click()
  await expect(button(page, 'Отменить')).toBeInViewport()

  // Пока ждём, можно посмотреть другого, а полоска вернёт к своему.
  await panel(page, 'Боты').getByRole('button', { name: /Spoon/ }).click()
  await page.keyboard.press('Escape')
  await button(page, /Зовём Boris/).click()
  await expect(sheet.getByRole('heading', { name: 'Позвать игрока' })).toBeVisible()
  await sheet.getByRole('button', { name: 'Закрыть' }).click()
  ogs.decline('No', 'other')
  await button(page, 'Понятно').click()
  await expect(button(page, 'Понятно')).toHaveCount(0)
  await button(page, 'Создать заявку').click()
  await sheet.getByRole('button', { name: 'Создать' }).click()
  await sheet.getByRole('button', { name: 'Закрыть' }).click()
  ogs.accept()
  await expect(new Table(page).sheet.getByText('Ходит Boris.')).toBeVisible()
  await expect(sheet).toBeHidden()
})

test('телефон: лист закрывается, если потянуть его вниз', async ({ browser, site }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true })
  const page = await context.newPage()
  await enter(page, site)
  await button(page, 'Создать заявку').tap()
  const sheet = page.getByRole('dialog', { name: 'Условия партии' })
  await expect(sheet).toBeVisible()
  const { x, y, width } = (await sheet.boundingBox())!
  const cdp = await context.newCDPSession(page)
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', by = 0) =>
    cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: type === 'touchEnd' ? [] : [{ x: x + width / 2, y: y + 14 + by }],
    })
  await touch('touchStart')
  for (const by of [20, 60, 110, 160]) await touch('touchMove', by)
  await touch('touchEnd')
  await expect(sheet).toBeHidden()
  await context.close()
})
