// Вкладка «Партия»: соперники, условия свободной партии, ожидающие партии и разделы.
import type { Page } from '@playwright/test'
import { openGame } from '../support/bot.ts'
import { expect, test } from '../support/fixtures.ts'
import { OPEN, savedGame } from '../support/matches.ts'
import { progressAt } from '../support/states.ts'
import { Table } from '../support/table.ts'

const main = (page: Page) => page.getByRole('main')
const pick = (page: Page, row: string, name: string) =>
  main(page).getByRole('radiogroup', { name: row }).getByRole('radio', { name, exact: true })
const FAR = progressAt(30, 1)

test('П-12 цвет и фора: пояснение меняется вместе с выбором', async ({ open }) => {
  const page = await open({ hash: 'play', state: FAR })
  const says = (text: string) => expect(main(page).getByText(text)).toBeVisible()
  await says('Вы ходите первыми, поэтому соперник получает 6,5 очка коми.')
  await pick(page, 'Ваш цвет', 'Белые').click()
  await says('Вы ходите вторыми и получаете за это 6,5 очка коми.')
  await pick(page, 'Фора', '1').click()
  await says('Соперник ходит первым, а коми всего 0,5. Камень заранее не ставится.')
  await pick(page, 'Фора', '3').click()
  await says('3 камня соперника уже стоят на доске, первыми ходите вы. Коми 0,5.')
  await pick(page, 'Ваш цвет', 'Чёрные').click()
  await says('3 ваших камня уже стоят на доске, первым ходит соперник. Коми 0,5.')
  await expect(pick(page, 'Фора', '3')).toHaveAttribute('aria-checked', 'true')
})

test('П-12 на 13×13 больше форы, на 9×9 лишняя убирается', async ({ open }) => {
  const page = await open({ hash: 'play', state: FAR })
  await expect(pick(page, 'Фора', '6')).toHaveCount(0)
  await pick(page, 'Доска', '13×13').click()
  await pick(page, 'Фора', '9').click()
  await pick(page, 'Доска', '9×9').click()
  await expect(pick(page, 'Фора', '5')).toHaveAttribute('aria-checked', 'true')
})

test('П-12 партия открывается с выбранными условиями', async ({ open }) => {
  const page = await open({ hash: 'play', state: FAR, hurry: 8 })
  await main(page).getByRole('button', { name: 'Горо' }).click()
  await expect(main(page).getByRole('heading', { level: 1, name: 'Горо' })).toBeVisible()
  await pick(page, 'Доска', '13×13').click()
  await pick(page, 'Ваш цвет', 'Белые').click()
  await pick(page, 'Фора', '2').click()
  await main(page).getByRole('button', { name: 'Сесть за доску' }).click()
  const table = new Table(page)
  await expect(table.sheet.getByText('Горо', { exact: true }).first()).toBeVisible()
  await table.tap('gg')
  await expect.poll(async () => (await openGame(page, 'free'))?.log.length ?? 0, { timeout: 20_000 }).toBe(2)
  expect(await openGame(page, 'free')).toMatchObject({ ho: 2, D: { foe: 'goro', n: 13, komi: 0.5 } })
})

test('П-11 партия ждёт на вкладке и продолжается оттуда', async ({ open }) => {
  const page = await open({ hash: 'play', state: { ...FAR, open: { goro: savedGame(OPEN.goro) } } })
  await main(page)
    .getByRole('button', { name: /Горо ждёт за доской/ })
    .click()
  await expect(new Table(page).sheet.getByText('Продолжаем с хода 9.')).toBeVisible()
})

test('кого ещё не встретили, за доску не посадить', async ({ open }) => {
  const page = await open({ hash: 'play', state: progressAt(0, 1) })
  await expect(main(page).getByRole('button', { name: 'Фуми' })).toBeDisabled()
  await expect(main(page).getByRole('button', { name: 'Виктор' })).toBeDisabled()
})

test('разделы меняют адрес, «Назад» возвращает к соперникам', async ({ open }) => {
  const page = await open({ hash: 'play', state: FAR })
  await main(page).getByRole('tab', { name: 'С другом' }).click()
  await expect(page).toHaveURL(/#play\/friend$/)
  await expect(main(page).getByRole('tab', { name: 'С другом' })).toHaveAttribute('aria-selected', 'true')
  await main(page).getByRole('tab', { name: 'OGS', exact: true }).click()
  await expect(page).toHaveURL(/#play\/live$/)
  await main(page).getByRole('tab', { name: 'Соперники' }).click()
  await expect(page).toHaveURL(/#play$/)
  await page.goBack()
  await expect(main(page).getByRole('tab', { name: 'OGS', exact: true })).toHaveAttribute(
    'aria-selected',
    'true',
  )
})
