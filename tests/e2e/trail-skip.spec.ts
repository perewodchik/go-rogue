// Мимо задач и босса идут, только когда они не даются. И чем кончаются задачи ветки.
import { passProblem } from '../support/drills.ts'
import { expect, test } from '../support/fixtures.ts'
import { Table } from '../support/table.ts'
import { before, column, main, next, untilStone } from '../support/trail.ts'

test('источники задач подписаны названиями и ведут на свои страницы', async ({ open }) => {
  const page = await open({ state: before('mika'), hurry: 8 })
  await page.setViewportSize({ width: 1440, height: 900 })
  await column(page).getByRole('button', { name: 'Решать' }).click()
  const table = new Table(page)
  await passProblem(table, '0.09', 0)
  await passProblem(table, '0.09', 1)
  await expect(table.sheet.getByText('Источники:')).toBeVisible()
  for (const [name, id] of [
    ['Beginner Exercise 205', 'BeginnerExercise205'],
    ['Kyu Exercise 98', 'KyuExercise98'],
  ] as const)
    await expect(table.sheet.getByRole('link', { name, exact: true })).toHaveAttribute(
      'href',
      `https://senseis.xmp.net/?${id}`,
    )
  await expect(table.sheet.getByText('https://')).toHaveCount(0)
})

test('ветку пропустить не предлагают: дорогу она не держит', async ({ open }) => {
  const page = await open({ state: before('0.03', [], { miss: { 'drill-0.02': 9 } }) })
  await page.setViewportSize({ width: 390, height: 844 })
  await next(page).click()
  await expect(main(page).getByRole('dialog').getByRole('button')).toHaveText(['Решать'])
  // Верх следующего камня под карточкой, нажимают на видимый низ.
  await main(page)
    .locator('[data-step="0.03"]')
    .getByRole('button')
    .click({ position: { x: 34, y: 60 } })
  await expect(main(page).getByRole('dialog').getByRole('button', { name: 'Начать урок' })).toBeVisible()
})

test('ветка закрыта, пока не пройден её урок', async ({ open }) => {
  const page = await open({ state: before('0.12') })
  await page.setViewportSize({ width: 390, height: 844 })
  const closed = main(page).getByRole('button', { name: 'Задачи: Зачем нужны два глаза' })
  const card = main(page).getByRole('dialog')
  // После смены размера дорога строится заново, и раннее нажатие пропадает.
  await expect(async () => {
    if (!(await card.isVisible())) await closed.click()
    await expect(card.getByText('Откроется после шага «Прижать к краю».')).toBeVisible({ timeout: 500 })
  }).toPass()
  await expect(card.getByRole('button')).toHaveCount(0)
})

test('камень с задачами пропускают после трёх ошибок, а потом можно вернуться', async ({ open }) => {
  const page = await open({ state: { ...before('0.05'), done: untilStone(), miss: { 'set-tea-1': 3 } } })
  await page.setViewportSize({ width: 390, height: 844 })
  await next(page).click()
  await main(page).getByRole('dialog').getByRole('button', { name: 'Пропустить' }).click()
  // Остались на тропе: следующий шаг открыт, но сам не начался.
  await expect(main(page).locator('[data-step="0.05"][data-now]')).toHaveCount(1)
  await expect(new Table(page).sheet).toBeHidden()
  const skipped = main(page).locator('[data-step="set-tea-1"]').getByRole('button')
  await expect(skipped).toHaveAccessibleName('Снять и не попасться. Пропущено, можно вернуться')
  await skipped.click()
  await expect(main(page).getByRole('dialog').getByRole('button', { name: 'Решать' })).toBeVisible()
})

const lost = (l: number) => before('goro', ['skip-0.20'], { beat: { goro: { w: 0, l } } })
test('после двух поражений босса пропустить нельзя', async ({ open }) => {
  const page = await open({ state: lost(2) })
  await page.setViewportSize({ width: 1440, height: 900 })
  await expect(column(page).getByRole('button', { name: 'Сесть за доску' })).toBeVisible()
  await expect(column(page).getByRole('button', { name: 'Пропустить' })).toHaveCount(0)
})

test('после трёх поражений босса пропускают, и ворота открываются', async ({ open }) => {
  const page = await open({ state: lost(3) })
  await page.setViewportSize({ width: 1440, height: 900 })
  await column(page).getByRole('button', { name: 'Пропустить' }).click()
  await expect(main(page).getByText('Ворота открыты. За подписью можно вернуться.')).toBeVisible()
  await expect(main(page).getByText('Ваш шаг в другом районе')).toBeVisible()
})
