// «Турнир ботов» на вкладке «Разработка»: боты играют друг с другом, счёт копится между запусками.
import type { Page } from '@playwright/test'
import { expect, test } from '../support/fixtures.ts'

const main = (page: Page) => page.getByRole('main')
const button = (page: Page, name: string | RegExp) => main(page).getByRole('button', { name })
const choose = (page: Page, row: string, name: string) =>
  main(page).getByRole('radiogroup', { name: row, exact: true }).getByRole('radio', { name, exact: true })
const saved = (page: Page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem('tropa.bots.v1') ?? 'null')?.games.length ?? 0)

test('слабая пара быстро доигрывает, счёт переживает перезагрузку, партию можно пролистать', async ({
  open,
}) => {
  test.setTimeout(60_000)
  const page = await open({ hash: 'dev' })
  await main(page).getByRole('tab', { name: 'Боты' }).click()
  await expect(page).toHaveURL(/#dev\/bots$/)
  await choose(page, 'Партий', '2').click()
  await choose(page, 'Скорость', 'Быстро').click()
  await button(page, 'Начать: 2 партии').click()
  await expect(button(page, 'Начать: 2 партии')).toBeVisible({ timeout: 40_000 })
  expect(await saved(page)).toBe(2)
  await expect(main(page).getByText('Всего сыграно: 2 партии')).toBeVisible()

  await page.reload()
  await expect(main(page).getByText('Всего сыграно: 2 партии')).toBeVisible()
  await expect(main(page).getByText('Горо и Мика: пока неясно, мало партий', { exact: false })).toBeVisible()
  await expect(main(page).getByRole('row', { name: /^Мика [·\s]*\d\/2/ })).toBeVisible()

  await main(page)
    .getByRole('button', { name: /выиграли/ })
    .first()
    .click()
  await button(page, 'К началу').click()
  await expect(main(page).getByText(/^Ход 0 из \d+$/)).toBeVisible()
  await button(page, 'Ход вперёд').click()
  await expect(main(page).getByText(/^Ход 1 из \d+$/)).toBeVisible()
  await button(page, 'Закрыть запись').click()

  await button(page, 'Начать счёт заново').click()
  await button(page, 'Стереть партии').click()
  await expect(main(page).getByText('Здесь появятся сыгранные партии', { exact: false })).toBeVisible()
  expect(await saved(page)).toBe(0)
})

test('пауза держит партию, уход с вкладки её прекращает', async ({ open }) => {
  const page = await open({ hash: 'dev/bots' })
  await choose(page, 'Скорость', 'Обычно').click()
  await button(page, /^Начать: /).click()
  const status = main(page).getByText(/^Ход \d+\. Ходят/)
  await expect(status).toBeVisible()
  await button(page, 'Пауза').click()
  await page.waitForTimeout(700)
  const held = await status.textContent()
  await page.waitForTimeout(1500)
  expect(await status.textContent()).toBe(held)
  await button(page, 'Продолжить').click()
  await expect(status).not.toHaveText(held!)

  await main(page).getByRole('tab', { name: 'Дизайн' }).click()
  await main(page).getByRole('tab', { name: 'Боты' }).click()
  await expect(button(page, /^Начать: /)).toBeVisible()
  expect(await saved(page)).toBe(0)
})

test('Замечание 77: в турнире играют только те, кого выбрали, а ниже сказано, как боты думают', async ({
  open,
}) => {
  const page = await open({ hash: 'dev/bots' })
  await choose(page, 'Кого с кем', 'Турнир').click()
  await choose(page, 'Партий', '2').click()
  const roster = main(page).getByRole('group', { name: 'Кто участвует' })
  await expect(roster.getByRole('button', { pressed: true })).toHaveCount(14)
  await button(page, 'Снять всех').click()
  await expect(button(page, 'Выберите хотя бы двух')).toBeDisabled()
  for (const name of ['Мика', 'Горо', 'Тома']) await roster.getByRole('button', { name }).click()
  await expect(main(page).getByText('Участвуют: 3 из 14')).toBeVisible()
  // Три пары по две партии.
  await expect(button(page, 'Начать: 6 партий')).toBeEnabled()
  await roster.getByRole('button', { name: 'Тома' }).click()
  await expect(button(page, 'Начать: 2 партии')).toBeEnabled()
  const table = main(page).getByRole('group', { name: 'Чем боты отличаются' })
  await expect(table.getByRole('row', { name: /^Мика 45 / })).toContainText('В 50% случаев')
})

test('счёт с ботами OGS: у каждой доски своя таблица, из клетки открывается запись партии', async ({
  open,
}) => {
  const page = await open({ hash: 'dev/bots' })
  const table = main(page).getByRole('group', { name: 'Счёт с ботами OGS' })
  const pair = table.getByRole('button', { name: /^Кэй и GnuGo: побед \d+ из \d+$/ })
  await expect(table.getByRole('row', { name: /^Кэй / })).toContainText('кю')

  await pair.click()
  await expect(main(page).getByRole('heading', { name: 'Кэй · GnuGo' })).toBeVisible()
  await button(page, /выиграли/)
    .first()
    .click()
  await expect(main(page).getByText(/^Ход (\d+) из \1$/)).toBeVisible()
  await button(page, 'К началу').click()
  await expect(main(page).getByText('Доска пуста, первыми ходят чёрные.')).toBeVisible()

  // На другой доске этой записи нет.
  await main(page).getByRole('tab', { name: '19×19' }).click()
  await expect(button(page, 'Закрыть запись')).toBeHidden()
})

test('кого обыгрывает: у каждого бота все три доски рядом', async ({ open }) => {
  const page = await open({ hash: 'dev/bots' })
  const board = main(page).getByRole('region', { name: '9×9' })
  // Сначала открыт самый сильный из измеренных, а он меняется с каждым замером.
  await main(page).getByRole('group', { name: 'Наш бот' }).getByRole('button', { name: 'Кэй' }).click()
  // Счёт сыгранных партий и расчёт по рейтингу видны оба.
  await expect(board.getByRole('listitem').filter({ hasText: 'GnuGo' })).toContainText(/\d+ из \d+/)
  await expect(board.getByRole('listitem').filter({ hasText: 'Amaranthus' })).toContainText('≈')
  // Слабые сверху, сильные снизу. Имён не ждём: рейтинги OGS меняются с каждым пересчётом.
  const beaten = await board.getByRole('list').first().getByRole('listitem').allInnerTexts()
  const kyu = beaten.map((text) => Number(/(\d+) кю/.exec(text)?.[1]))
  expect(kyu.length).toBeGreaterThan(5)
  expect(kyu).toEqual(kyu.toSorted((a, b) => b - a))
  const kei = await board.getByText(/^Обыгрывает \d+ из \d+$/).innerText()
  await main(page).getByRole('group', { name: 'Наш бот' }).getByRole('button', { name: 'Горо' }).click()
  await expect(board.getByText(kei)).toBeHidden()
  await expect(main(page).getByRole('region', { name: '19×19' })).toBeVisible()
})

test('партия на 13×13 идёт в счёт только своей доски', async ({ open }) => {
  test.setTimeout(60_000)
  const page = await open({ hash: 'dev/bots' })
  await main(page).getByRole('tab', { name: '13×13' }).click()
  await choose(page, 'Партий', '2').click()
  await choose(page, 'Скорость', 'Быстро').click()
  await button(page, 'Начать: 2 партии').click()
  await expect(main(page).getByText('Всего сыграно: 2 партии')).toBeVisible({ timeout: 45_000 })
  await main(page).getByRole('tab', { name: '9×9' }).click()
  await expect(main(page).getByText('Здесь появятся сыгранные партии', { exact: false })).toBeVisible()
})
