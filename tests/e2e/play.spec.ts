// Вкладка «Партия»: соперники, условия свободной партии, начатые партии и разделы.
import type { Page } from '@playwright/test'
import { openGame } from '../support/bot.ts'
import { expect, test } from '../support/fixtures.ts'
import { OPEN, savedGame } from '../support/matches.ts'
import { progressAt } from '../support/states.ts'
import { Table } from '../support/table.ts'

const main = (page: Page) => page.getByRole('main')
const pick = (page: Page, row: string, name: string) =>
  main(page).getByRole('radiogroup', { name: row }).getByRole('radio', { name, exact: true })
const handicap = (page: Page) => main(page).getByRole('group', { name: 'Фора' })
const more = async (page: Page, times: number) => {
  for (let i = 0; i < times; i++) await handicap(page).getByRole('button', { name: 'Больше' }).click()
}
const FAR = progressAt(30, 1)

test('П-12 с форой жребия нет, а на 9×9 лишняя фора убирается', async ({ open }) => {
  const page = await open({ hash: 'play', state: FAR })
  await pick(page, 'Цвет', 'Жребий').click()
  await pick(page, 'Доска', '13×13').click()
  await more(page, 9)
  await expect(handicap(page)).toContainText('9 камней')
  await expect(pick(page, 'Цвет', 'Жребий')).toBeDisabled()
  await expect(pick(page, 'Цвет', 'Чёрные')).toBeChecked()
  await pick(page, 'Доска', '9×9').click()
  await expect(handicap(page)).toContainText('5 камней')
  await expect(handicap(page).getByRole('button', { name: 'Больше' })).toBeDisabled()
})

test('П-12 партия открывается с выбранными условиями', async ({ open }) => {
  const page = await open({ hash: 'play', state: FAR, hurry: 8 })
  await main(page).getByRole('radio', { name: /^Горо/ }).click()
  await expect(main(page).getByRole('heading', { level: 2, name: 'Горо' })).toBeVisible()
  await pick(page, 'Доска', '13×13').click()
  await pick(page, 'Цвет', 'Белые').click()
  await more(page, 2)
  await main(page).getByRole('button', { name: 'Сесть за доску' }).click()
  const table = new Table(page)
  await expect(table.sheet.getByText('Горо', { exact: true }).first()).toBeVisible()
  await table.tap('gg')
  await expect.poll(async () => (await openGame(page, 'free'))?.log.length ?? 0, { timeout: 20_000 }).toBe(2)
  expect(await openGame(page, 'free')).toMatchObject({ ho: 2, D: { foe: 'goro', n: 13, komi: 0.5 } })
})

test('П-11 партия ждёт на вкладке и продолжается оттуда', async ({ open }) => {
  const page = await open({ hash: 'play', state: { ...FAR, open: { goro: savedGame(OPEN.goro) } } })
  const waiting = main(page).getByRole('region', { name: 'Продолжить' })
  await waiting.getByRole('button', { name: /^Горо.*Ваш ход/ }).click()
  await expect(new Table(page).sheet.getByText(/^Ход 9 ·/)).toBeVisible()
})

test('кого ещё не встретили, за доску не посадить', async ({ open }) => {
  const page = await open({ hash: 'play', state: progressAt(0, 1) })
  await expect(main(page).getByRole('radio', { name: /^Фуми/ })).toBeDisabled()
  await expect(main(page).getByRole('radio', { name: /^Виктор/ })).toBeDisabled()
})

test('соперник из адреса уже выбран', async ({ open }) => {
  const page = await open({ hash: 'play/goro', state: FAR })
  await expect(main(page).getByRole('radio', { name: /^Горо/ })).toBeChecked()
  await page.evaluate(() => (location.hash = 'play/mika'))
  await expect(main(page).getByRole('radio', { name: /^Мика/ })).toBeChecked()
})

test('разделы меняют адрес, «Назад» возвращает к прежнему', async ({ open }) => {
  const page = await open({ hash: 'play', state: FAR })
  const tab = (name: RegExp) => main(page).getByRole('tab', { name })
  await tab(/^С другом/).click()
  await expect(page).toHaveURL(/#play\/friend$/)
  await expect(tab(/^С другом/)).toHaveAttribute('aria-selected', 'true')
  await tab(/^OGS/).click()
  await expect(page).toHaveURL(/#play\/live$/)
  await tab(/^Соперники/).click()
  await expect(page).toHaveURL(/#play$/)
  await page.goBack()
  await expect(tab(/^OGS/)).toHaveAttribute('aria-selected', 'true')
})

test('Замечание 135: Нао стоит отдельно от ряда, его сила идёт за игроком', async ({ open }) => {
  const page = await open({ hash: 'play', state: FAR })
  const rivals = main(page).getByRole('radiogroup', { name: 'Соперник' }).getByRole('radio')
  const nao = rivals.filter({ hasText: 'Нао' })
  await expect(nao).toHaveCount(1)
  await expect(nao).toContainText(/сейчас \d+ кю/)
  const [own, other] = [(await nao.boundingBox())!, (await rivals.nth(1).boundingBox())!]
  expect(own.width).toBeGreaterThan(other.width * 3)
  expect(own.y + own.height).toBeLessThanOrEqual(other.y)
  await nao.click()
  await expect(main(page).getByRole('heading', { level: 2, name: 'Нао' })).toBeVisible()
})
