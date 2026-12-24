// Партия с соперником на тропе.
import { target } from '../support/app.ts'
import { boardOf, openGame, strongMove } from '../support/bot.ts'
import { expect, test } from '../support/fixtures.ts'
import { progressAt, ROUTE } from '../support/states.ts'
import { Table } from '../support/table.ts'

const before = (id: string) => progressAt(ROUTE.indexOf(id), 1)

test('П-2 первая партия с Микой: выигрывает тот, кто первым снимет камень', async ({ open }) => {
  test.slow()
  const page = await open({ state: before('mika-first'), hurry: 8 })
  await page
    .getByRole('button', { name: /Следующий шаг/ })
    .first()
    .click()
  await page.getByRole('dialog').getByRole('button', { name: 'Сесть за доску' }).click()
  const table = new Table(page)
  await expect(table.sheet.getByText('Побеждает тот, кто первым снимет камень')).toBeVisible()
  await expect(table.button(/Чай/)).toBeVisible()
  await expect(table.button(/Веер/)).toHaveCount(0)
  const won = table.sheet.getByRole('heading', { name: 'Победа' })
  const lost = table.sheet.getByRole('heading', { name: 'Не в этот раз' })
  let losses = 0
  for (let turn = 0; turn < 60 && !(await won.isVisible()); turn++) {
    // Мика тоже умеет снимать камни: тогда играем ещё раз.
    if (await lost.isVisible()) {
      losses++
      await expect(table.sheet.getByText('Мика снимает камень раньше')).toBeVisible()
      await table.button('Ещё партию').click()
      await expect(lost).toBeHidden()
    }
    const game = await openGame(page, 'mika-first')
    await table.tap((await strongMove(game, 1))!)
    await expect(async () => {
      const now = await openGame(page, 'mika-first')
      const isOver = (await won.isVisible()) || (await lost.isVisible())
      expect(isOver || (now?.log.length ?? 0) > (game?.log.length ?? 0) + 1).toBe(true)
    }).toPass({ timeout: 10_000 })
  }
  await expect(won).toBeVisible()
  await expect(table.sheet.getByText('Первый камень снят, и он ваш')).toBeVisible()
  await table.button('Дальше').click()
  await expect(page.getByRole('navigation')).toBeVisible()
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('tropa.v1')!))
  expect(saved.done['mika-first']).toBe(1)
  expect(saved.beat['mika-first']).toMatchObject({ w: 1, l: losses })
  expect(saved.games[0]).toMatchObject({ kind: 'bot', foe: 'mika', won: true })
})

test('П-3 П-11 помощь тратится, ход возвращается, партия продолжается с того же места', async ({ open }) => {
  const page = await open({ state: before('nao1'), hurry: 8 })
  await page
    .getByRole('button', { name: /Следующий шаг/ })
    .first()
    .click()
  await page.getByRole('dialog').getByRole('button', { name: 'Сесть за доску' }).click()
  const table = new Table(page)
  const length = async () => (await openGame(page, 'nao1'))?.log.length ?? 0
  await table.tap('ee')
  await expect.poll(length, { timeout: 15_000 }).toBe(2)
  await expect(table.button(/Песок/)).toBeEnabled()
  await table.button(/Песок/).click()
  await expect.poll(length).toBe(0)
  await table.tap('ee')
  await expect.poll(length, { timeout: 15_000 }).toBe(2)
  await expect(table.button(/Веер/)).toBeEnabled()
  await table.button(/Веер/).click()
  await expect(table.sheet.getByText('Пока рано считать: границ ещё нет.')).toBeVisible()
  await table.button(/Чай/).click()
  await expect(table.sheet.getByText(/^Попробуйте сюда\./)).toBeVisible({ timeout: 15_000 })
  const left = await openGame(page, 'nao1')
  expect(left).toMatchObject({ help: { tea: 2, sand: 2, fan: 3 } })
  await page.getByRole('button', { name: 'На тропу' }).click()
  await page.reload()
  await page
    .getByRole('button', { name: /Следующий шаг/ })
    .first()
    .click()
  await page.getByRole('dialog').getByRole('button', { name: 'Продолжить партию' }).click()
  await expect(table.sheet.getByText('Продолжаем с хода 3.')).toBeVisible()
  expect(boardOf((await openGame(page, 'nao1'))!).moves).toBe(2)
})

test('П-5 П-6 сдача с подтверждением, поражение записано', async ({ open }) => {
  const page = await open({ state: before('nao1'), hurry: 8 })
  await page
    .getByRole('button', { name: /Следующий шаг/ })
    .first()
    .click()
  await page.getByRole('dialog').getByRole('button', { name: 'Сесть за доску' }).click()
  const table = new Table(page)
  await table.button('Сдаться').click()
  await expect(table.sheet.getByText('Сдаться? Партия запишется как поражение.')).toBeVisible()
  if (target === 'new') await table.expectTwins('Играть дальше', 'Сдаться')
  await table.button('Играть дальше').click()
  await table.button('Сдаться').click()
  await table.button('Сдаться').click()
  await expect(table.sheet.getByRole('heading', { name: 'Не в этот раз' })).toBeVisible()
  await expect(table.sheet.getByText('Вы сдались')).toBeVisible()
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('tropa.v1')!))
  expect(saved.beat.nao1).toMatchObject({ w: 0, l: 1, s: -1 })
})
