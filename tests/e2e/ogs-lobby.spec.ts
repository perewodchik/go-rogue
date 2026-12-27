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

test('видно, кто ищет партию, и можно согласиться', async ({ page, site }) => {
  const ogs = await enter(page, site)
  const offers = page.getByRole('region', { name: 'Ищут партию' })
  await expect(offers.getByRole('button', { name: /Kohai.*3 мин \+ 10 с/ })).toBeVisible()
  // Кто не по силе, командные и неквадратные партии не показаны.
  for (const name of [/Sensei/, /Team/, /Wide/]) await expect(button(page, name)).toHaveCount(0)
  await offers.getByRole('tab', { name: 'Не спеша · 1' }).click()
  await expect(offers.getByRole('button', { name: /Slowpoke.*19×19.*1 день на ход/ })).toBeVisible()
  await offers.getByRole('tab', { name: 'Сейчас · 1' }).click()
  await button(page, /Kohai/).click()
  // Чёрными играет автор заявки.
  await expect(offers.getByText('Белые', { exact: true })).toBeVisible()
  await expect(offers.getByText('Китайские')).toBeVisible()
  await button(page, 'Сыграть').click()
  await expect(new Table(page).sheet.getByText('Ваш ход.')).toBeVisible()
  expect(ogs.asked).toContain('POST /api/v1/challenges/61/accept/')
})

test('своя заявка со своими условиями, отмена и начало партии', async ({ page, site }) => {
  const ogs = await enter(page, site)
  const own = page.getByRole('region', { name: 'Своя заявка' })
  await pick(page, '13×13')
  await pick(page, 'Чёрные')
  await pick(page, 'Китайские')
  await expect(own.getByRole('group', { name: 'Коми' })).toContainText('7,5')
  await own.getByRole('group', { name: 'Коми' }).getByRole('button', { name: 'Меньше' }).click()
  await button(page, 'Создать заявку').click()
  await expect(page.getByText('Ждём соперника')).toBeVisible()
  expect(ogs.sent).toMatchObject({
    challenger_color: 'black',
    min_ranking: 17,
    max_ranking: 26,
    game: { width: 13, rules: 'chinese', komi_auto: 'custom', komi: 6.5, ranked: false },
  })
  await expect.poll(() => ogs.last('challenge/keepalive')).toMatchObject({ challenge_id: 31, game_id: 800 })
  await button(page, 'Отменить').click()
  await expect.poll(() => ogs.asked).toContain('DELETE /api/v1/me/challenges/31/')

  // По дню на ход ждать не надо: заявка висит сама.
  await pick(page, 'День')
  await button(page, 'Создать заявку').click()
  await expect(page.getByText('Заявка создана, ждать не нужно')).toBeVisible()
  expect(ogs.sent).toMatchObject({
    game: { time_control_parameters: { system: 'simple', per_move: 86_400 } },
  })

  // Условия помнятся.
  await page.reload()
  await expect(page.getByRole('radio', { name: '13×13' })).toBeChecked()
  await pick(page, '3 мин')
  await page.getByLabel('Кому').fill('boris')
  await button(page, 'Позвать boris').click()
  await expect(page.getByText('Зовём boris')).toBeVisible()
  expect(ogs.sent).toMatchObject({ min_ranking: -1000 })
  ogs.accept()
  await expect(new Table(page).sheet.getByText('Ходит Boris.')).toBeVisible()
})

test('бот: только то, на что он согласен, и понятный отказ', async ({ page, site }) => {
  const ogs = await enter(page, site)
  await page.getByRole('tablist', { name: 'С кем играть на OGS' }).getByRole('tab', { name: 'Боты' }).click()
  const bots = page.getByRole('radiogroup', { name: 'Бот' })
  await expect(bots.getByRole('radio')).toHaveCount(4)
  await expect(bots.getByRole('radio', { name: /only19/ })).toBeChecked()
  await expect(page.getByRole('radio', { name: '9×9', exact: true })).toBeDisabled()
  await expect(page.getByRole('radio', { name: '19×19', exact: true })).toBeChecked()
  await expect(page.getByRole('radio', { name: 'День' })).toBeDisabled()
  await bots.getByRole('radio', { name: /Spoon/ }).click()
  await expect(page.getByRole('radio', { name: '9×9', exact: true })).toBeChecked()
  await page.getByRole('group', { name: 'Фора' }).getByRole('button', { name: 'Меньше' }).click()
  await page.getByText('На рейтинг').click()
  // Бот берёт не больше двух минут на старт, хотя обычно предлагаем три.
  await expect(page.getByText('Часы: 2 мин + 10 с')).toBeVisible()
  await button(page, 'Позвать бота').click()
  await expect(page.getByText('Зовём Spoon')).toBeVisible()
  expect(ogs.asked).toContain('POST /api/v1/players/903/challenge/')
  expect(ogs.sent).toMatchObject({
    game: { width: 9, handicap: -1, ranked: true, time_control_parameters: { initial_time: 120 } },
  })
  ogs.decline('Too many games', 'too_many_live_games')
  await expect(page.getByText(/Бот сейчас занят/)).toBeVisible()
  await button(page, 'Позвать бота').click()
  await expect(page.getByText('Зовём Spoon')).toBeVisible()
  ogs.accept()
  await expect(new Table(page).sheet.getByText('Ходит Boris.')).toBeVisible()
})

test('гость видит заявки, но играть может только после входа', async ({ page, site }) => {
  await enter(page, site, false)
  await expect(button(page, /Sensei/)).toBeVisible()
  await button(page, /Kohai/).click()
  await expect(page.getByText('Рейтинг', { exact: true })).toBeVisible()
  await expect(button(page, 'Сыграть')).toHaveCount(0)
})
