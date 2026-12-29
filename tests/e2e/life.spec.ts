// Сборник «Жизнь и смерть»: серии по двенадцать, ответы белых, ошибка до конца, подсказка, шаг к соседней.
import type { Page } from '@playwright/test'
import { lifeMoves, lifeProblems, loadLifeAnswers } from '../../packages/content/src/index.ts'
import { expect, test } from '../support/fixtures.ts'
import { savedIn } from '../support/start.ts'
import { progressAt } from '../support/states.ts'
import { Table } from '../support/table.ts'

const hurry = 8
const LIST = 'drills/life'
const answers = await loadLifeAnswers()
const readWith = (keys: string[]) => ({
  ...progressAt(3, 1),
  read: Object.fromEntries(keys.map((key) => [key, 1])),
})

/** Ждёт, пока белые ответят: курсор над пустым низом доски, и стол снова пускает туда камень. */
async function awaitTurn(table: Table): Promise<void> {
  const { x, y, width, height } = (await table.board.boundingBox())!
  await table.page.mouse.move(x + width / 2, y + height * 0.8)
  await expect(table.board).toHaveAttribute('data-can')
}
/** Решает задачу верными ходами до кнопки «Дальше» или итога. */
async function solve(table: Table, n: number): Promise<void> {
  const turns = answers.get(n)!
  for (let at = 0; ;) {
    const [point] = lifeMoves(turns[at]!)
    await awaitTurn(table)
    await expect(table.sheet.getByText('Ход чёрных', { exact: true })).toBeVisible()
    await table.tap(point!)
    const { next } = Object.entries(turns[at]!).find(([points]) => points.split(' ').includes(point!))![1]
    if (next === undefined) return
    at = next
    await expect(table.sheet.getByText('Верно. Белые сопротивляются, продолжайте.')).toBeVisible()
  }
}
/** Ошибка, после которой ещё можно играть. */
const mistakeOf = (n: number) =>
  Object.entries(answers.get(n)?.[0] ?? {})
    .find(([points, { good, next, reply }]) => !good && reply && next !== undefined && points !== 'else')?.[0]
    .split(' ')[0]
/** Номер задачи справа от имени. */
const numberOn = (table: Table, n: number) => table.sheet.getByText(`Задача ${n}`, { exact: true })
const isWide = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)

test('З-10 сборник виден в «Задачах», вся карточка ведёт в него, раскрыта одна серия', async ({ open }) => {
  const page = await open({ hash: 'drills', state: progressAt(3, 1) })
  const card = page.locator('section', { has: page.getByRole('link', { name: 'Задачи на жизнь и смерть' }) })
  await card.last().click({ position: { x: 40, y: 60 } })
  await expect(page.getByText('Серия 1–12: 0 из 12')).toBeVisible()
  await expect(page.getByRole('button', { name: /^Задача \d+, не решена/ })).toHaveCount(12)
  await page.getByRole('button', { name: /^Задачи 13–24/ }).click()
  await expect(page.getByRole('button', { name: /^Задача 13, / })).toBeVisible()
  await expect(page.getByRole('button', { name: /^Задача 1, / })).toBeHidden()
  await page.getByRole('button', { name: /^Задачи 37–48/ }).click()
  await expect(page.getByRole('button', { name: /^Задачи 37–48/ })).toBeInViewport()
})

test('З-11 решена: отметка, прогресс серии и следующая задача', async ({ open }) => {
  const page = await open({ hash: LIST, state: progressAt(3, 1), hurry })
  await page.getByRole('button', { name: 'Начать с первой' }).click()
  const table = new Table(page)
  await solve(table, 1)
  await expect(table.sheet.getByText('Серия 1–12: 1 из 12')).toBeVisible()
  await table.button('Дальше').click()
  await expect(numberOn(table, 2)).toBeVisible()
  expect((await savedIn(page))['read']).toMatchObject({ 'life/1': 1, 'life/1/clean': 1 })
  await page.getByRole('button', { name: 'Список' }).click()
  await expect(page.getByRole('button', { name: 'Задача 1, решена', exact: true })).toBeVisible()
})

test('З-12 на ошибку белые отвечают, начинают заново, и задача засчитана', async ({ open }) => {
  const { n } = lifeProblems.find((problem) => mistakeOf(problem.n))!
  const page = await open({ hash: LIST, state: progressAt(3, 1), hurry })
  await page.getByRole('button', { name: new RegExp(`^Задача ${n},`) }).click()
  const table = new Table(page)
  await awaitTurn(table)
  await table.tap(mistakeOf(n)!)
  await expect(table.sheet.getByText('Доиграйте или начните заново')).toBeVisible()
  await table.button('Заново').click()
  await solve(table, n)
  await expect(table.button('Дальше')).toBeVisible()
  expect((await savedIn(page))['read']).toMatchObject({ [`life/${n}/clean`]: 1 })
})

test('З-12 подсказка и решение после пяти ошибок, справа от имени', async ({ open }) => {
  const page = await open({ hash: LIST, state: progressAt(3, 1), hurry })
  await page.getByRole('button', { name: /^Задача 1,/ }).click()
  const table = new Table(page)
  const wrong = Object.entries(answers.get(1)![0]!)
    .find(([points, { good, reply }]) => !good && reply && points !== 'else')![0]
    .split(' ')[0]!
  for (let miss = 1; miss <= 5; miss++) {
    await expect(numberOn(table, 1)).toBeVisible()
    await awaitTurn(table)
    await table.tap(wrong)
    await expect(table.button('Заново')).toBeVisible()
    await expect(table.button('Подсказка')).toHaveCount(miss < 5 ? 0 : 1)
    if (miss < 5) await table.button('Заново').click()
  }
  await table.button('Подсказка').click()
  await expect(table.sheet.getByText('Ход чёрных', { exact: true })).toBeVisible()
  await table.button('Показать решение').click()
  await expect(table.button('Дальше')).toBeVisible()
  expect((await savedIn(page))['read']).not.toHaveProperty(['life/1/clean'])
})

test('З-13 стрелки у номера ведут к соседним задачам, у серии есть итог', async ({ open }) => {
  const done = Array.from({ length: 11 }, (_, i) => `life/${i + 1}`)
  const page = await open({ hash: LIST, state: readWith(done), hurry })
  await page.getByRole('button', { name: 'Продолжить с задачи 12' }).click()
  const table = new Table(page)
  await table.button('Предыдущая задача').click()
  await expect(numberOn(table, 11)).toBeVisible()
  await table.button('Следующая задача').click()
  await expect(numberOn(table, 12)).toBeVisible()
  await solve(table, 12)
  await table.button('Итог серии').click()
  await expect(table.sheet.getByRole('heading', { name: 'Серия решена!' })).toBeVisible()
  await table.button('Следующая серия').click()
  await expect(numberOn(table, 13)).toBeVisible()
})

test('З-14 на месте 63-й заглушка, после 62-й идёт 64-я', async ({ open }) => {
  const done = Array.from({ length: 61 }, (_, i) => `life/${i + 1}`)
  const page = await open({ hash: LIST, state: readWith(done), hurry })
  await expect(page.getByText('Пока нет')).toBeVisible()
  await expect(page.getByRole('button', { name: /^Задача 63,/ })).toHaveCount(0)
  await page.getByRole('button', { name: 'Продолжить с задачи 62' }).click()
  const table = new Table(page)
  await solve(table, 62)
  await table.button('Дальше').click()
  await expect(numberOn(table, 64)).toBeVisible()
  await table.button('Предыдущая задача').click()
  await expect(numberOn(table, 62)).toBeVisible()
})

for (const [width, height] of [
  [1366, 768],
  [390, 844],
] as const)
  test(`З-10 список и задача помещаются в ${width}×${height}`, async ({ open }) => {
    const page = await open({ hash: LIST, state: progressAt(3, 1), hurry })
    await page.setViewportSize({ width, height })
    expect(await isWide(page)).toBe(false)
    await page.getByRole('button', { name: 'Начать с первой' }).click()
    const table = new Table(page)
    await expect(numberOn(table, 1)).toBeInViewport({ ratio: 1 })
    expect(await isWide(page)).toBe(false)
  })
