// Сборник «Жизнь и смерть»: список десятками, ответы белых, ошибка до конца, номера под заданием.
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
  Object.entries(answers.get(n)![0]!)
    .find(([points, { good, next, reply }]) => !good && reply && next !== undefined && points !== 'else')![0]
    .split(' ')[0]!
const isWide = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)

test('З-10 сборник виден в «Задачах», раскрыта одна десятка', async ({ open }) => {
  const page = await open({ hash: 'drills', state: progressAt(3, 1) })
  await page.getByRole('link', { name: 'Задачи на жизнь и смерть' }).click()
  await expect(page.getByText('Решено 0 из 98')).toBeVisible()
  await expect(page.getByRole('button', { name: /^Задача \d+, не решена/ })).toHaveCount(10)
  await page.getByRole('button', { name: /^Задачи 11–20/ }).click()
  await expect(page.getByRole('button', { name: /^Задача 11, / })).toBeVisible()
  await expect(page.getByRole('button', { name: /^Задача 1, / })).toBeHidden()
  await page.getByRole('button', { name: /^Задачи 41–50/ }).click()
  await expect(page.getByRole('button', { name: /^Задачи 41–50/ })).toBeInViewport()
})

test('З-11 решена с первого раза: отметка и следующая задача', async ({ open }) => {
  const page = await open({ hash: LIST, state: progressAt(3, 1), hurry })
  await page.getByRole('button', { name: 'Начать с первой' }).click()
  const table = new Table(page)
  await solve(table, 1)
  await table.button('Дальше').click()
  await expect(table.sheet.getByRole('button', { name: 'Задача 1, решена с первого раза' })).toBeVisible()
  await expect(table.sheet.getByRole('button', { name: /^Задача 2,/ })).toHaveAttribute(
    'aria-current',
    'true',
  )
  expect((await savedIn(page))['read']).toMatchObject({ 'life/1': 1, 'life/1/clean': 1 })
})

test('З-12 на ошибку белые отвечают, ход возвращают и решают', async ({ open }) => {
  const n = lifeProblems.find((problem) => {
    const first = Object.entries(answers.get(problem.n)![0]!)
    return first.some(
      ([points, { good, next, reply }]) => !good && reply && next !== undefined && points !== 'else',
    )
  })!.n
  const page = await open({ hash: LIST, state: progressAt(3, 1), hurry })
  await page.getByRole('button', { name: new RegExp(`^Задача ${n},`) }).click()
  const table = new Table(page)
  await table.tap(mistakeOf(n))
  await expect(table.sheet.getByText('Доиграйте или верните ход')).toBeVisible()
  await table.button('Вернуть ход').click()
  await solve(table, n)
  await table.button('Дальше').click()
  await expect(table.sheet.getByRole('button', { name: `Задача ${n}, решена не сразу` })).toBeVisible()
})

test('З-12 решение показывают на доске, задача не засчитана как решённая сразу', async ({ open }) => {
  const page = await open({ hash: LIST, state: progressAt(3, 1), hurry })
  await page.getByRole('button', { name: 'Начать с первой' }).click()
  const table = new Table(page)
  await table.button('Подсказка').click()
  await table.button('Показать решение').click()
  await expect(table.button('Дальше')).toBeVisible()
  expect((await savedIn(page))['read']).not.toHaveProperty(['life/1/clean'])
})

test('З-13 по номерам ходят в любую сторону, у десятки есть итог', async ({ open }) => {
  const done = Array.from({ length: 9 }, (_, i) => `life/${i + 1}`)
  const page = await open({ hash: LIST, state: readWith(done), hurry })
  await page.getByRole('button', { name: 'Продолжить с задачи 10' }).click()
  const table = new Table(page)
  await table.sheet.getByRole('button', { name: /^Задача 3,/ }).click()
  await expect(table.sheet.getByRole('button', { name: /^Задача 3,/ })).toHaveAttribute(
    'aria-current',
    'true',
  )
  await table.sheet.getByRole('button', { name: /^Задача 10,/ }).click()
  await solve(table, 10)
  await table.button('Итог десятки').click()
  await expect(table.sheet.getByRole('heading', { name: 'Десятка решена!' })).toBeVisible()
  await table.button('Следующая десятка').click()
  await expect(table.sheet.getByRole('button', { name: /^Задача 11,/ })).toHaveAttribute(
    'aria-current',
    'true',
  )
})

test('З-14 на месте 63-й заглушка, после 62-й идёт 64-я', async ({ open }) => {
  const done = Array.from({ length: 61 }, (_, i) => `life/${i + 1}`)
  const page = await open({ hash: LIST, state: readWith(done), hurry })
  await expect(page.getByText('Пока нет')).toBeVisible()
  await expect(page.getByRole('button', { name: /^Задача 63,/ })).toHaveCount(0)
  await page.getByRole('button', { name: 'Продолжить с задачи 62' }).click()
  const table = new Table(page)
  await expect(table.sheet.getByRole('img', { name: 'Задачи 63 пока нет' })).toBeVisible()
  await solve(table, 62)
  await table.button('Дальше').click()
  await expect(table.sheet.getByRole('button', { name: /^Задача 64,/ })).toHaveAttribute(
    'aria-current',
    'true',
  )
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
    await expect(table.button('Подсказка')).toBeInViewport()
    await expect(table.sheet.getByRole('button', { name: /^Задача 10,/ })).toBeInViewport()
    expect(await isWide(page)).toBe(false)
  })
