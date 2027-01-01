// Сборник «Жизнь и смерть»: сотня одной таблицей, ответы белых, ошибка до конца, подсказка, шаг к соседней.
import type { Page } from '@playwright/test'
import { lifeBooks, lifeByName, lifeMoves, loadLifeAnswers, route } from '../../packages/content/src/index.ts'
import { expect, test } from '../support/fixtures.ts'
import { savedIn } from '../support/start.ts'
import { progressAt } from '../support/states.ts'
import { Table } from '../support/table.ts'

const hurry = 8
const LIST = 'drills/life'
const answers = await loadLifeAnswers('cho')
const lifeProblems = lifeBooks.cho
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
async function solve(table: Table, n: number, from = answers): Promise<void> {
  const turns = from.get(n)!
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
/** Таблица и просмотр сотни, где стоит эта задача. */
const hundredOf = (page: Page, n: number) => {
  const last = Math.ceil(n / 100) * 100
  return page.locator('section', {
    has: page.getByRole('heading', { name: `Задачи ${last - 99}–${last}`, exact: true }),
  })
}
/** Раскрывает сотню, если она свёрнута. */
async function unfold(page: Page, n: number): Promise<void> {
  const head = hundredOf(page, n).getByRole('heading').getByRole('button')
  if ((await head.getAttribute('aria-expanded')) === 'false') await head.click()
}
/** Клетка таблицы. */
const cellOf = (page: Page, n?: number) =>
  page.getByRole('radio', { name: new RegExp(`^Задача ${n ?? '\\d+'},`) })
/** Выбирает задачу в таблице и открывает её. Без номера: ту, что уже выбрана. */
async function start(page: Page, n = 0): Promise<void> {
  if (n) await cellOf(page, n).click()
  await hundredOf(page, n || 1)
    .getByRole('button', { name: 'Решать' })
    .click()
}
const isWide = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)

test('З-10 сборник виден в «Практике», вся карточка ведёт в него, каждая сотня одной таблицей', async ({
  open,
}) => {
  const page = await open({ hash: 'drills', state: progressAt(3, 1) })
  const card = page.locator('section', {
    has: page.getByRole('button', { name: 'Задачи на жизнь и смерть' }),
  })
  // На карточке счёт всего сборника, а не одной сотни.
  await expect(card.last().getByText(`Решено 0 из ${lifeProblems.length}`)).toBeVisible()
  await card.last().click({ position: { x: 40, y: 60 } })
  await expect(page.getByText('Решено 0 из 98')).toBeVisible()
  await expect(hundredOf(page, 1).getByRole('radio')).toHaveCount(98)
  await expect(page.getByText('Решено 0 из 93')).toBeVisible()
  for (const first of [101, 201, 301, 401, 501, 601, 701, 801]) {
    const own = lifeProblems.filter(({ n }) => n >= first && n < first + 100)
    await expect(hundredOf(page, first).getByRole('radio')).toHaveCount(0)
    await unfold(page, first)
    await expect(hundredOf(page, first).getByRole('radio')).toHaveCount(own.length)
  }
  await expect(cellOf(page, 1)).toBeChecked()
  await cellOf(page, 100).click()
  await expect(page.getByText('Задача 100', { exact: true })).toBeInViewport()
  await expect(hundredOf(page, 1).getByRole('button', { name: 'Решать' })).toBeInViewport({ ratio: 1 })
})

test('З-11 решена: отметка, прогресс сотни и следующая задача', async ({ open }) => {
  const page = await open({ hash: LIST, state: progressAt(3, 1), hurry })
  await start(page)
  const table = new Table(page)
  await solve(table, 1)
  await expect(table.sheet.getByText('Решено 1 из 98')).toBeVisible()
  await table.button('Дальше').click()
  await expect(numberOn(table, 2)).toBeVisible()
  expect((await savedIn(page))['read']).toMatchObject({ 'life/1': 1 })
  await page.getByRole('button', { name: 'Список' }).click()
  await expect(page.getByRole('radio', { name: 'Задача 1, решена', exact: true })).toBeVisible()
  await expect(cellOf(page, 2)).toBeChecked()
})

test('З-10 сотни сворачивают, и браузер это помнит', async ({ open }) => {
  const page = await open({ hash: LIST, state: progressAt(3, 1), hurry })
  await expect(hundredOf(page, 1).getByRole('radio')).toHaveCount(98)
  await hundredOf(page, 1).locator('header').click()
  await expect(page.getByRole('radio')).toHaveCount(0)
  await unfold(page, 501)
  await start(page, 501)
  await page.getByRole('button', { name: 'Список' }).click()
  await expect(cellOf(page, 501)).toBeVisible()
  await page.reload()
  await expect(cellOf(page, 501)).toBeVisible()
  await expect(cellOf(page, 1)).toHaveCount(0)
})

test('З-12 на ошибку белые отвечают, начинают заново, и задача засчитана', async ({ open }) => {
  const { n } = lifeProblems.find((problem) => mistakeOf(problem.n))!
  const page = await open({ hash: LIST, state: progressAt(3, 1), hurry })
  await start(page, n)
  const table = new Table(page)
  await awaitTurn(table)
  await table.tap(mistakeOf(n)!)
  await expect(table.sheet.getByText('Доиграйте или начните заново')).toBeVisible()
  await table.button('Заново').click()
  await solve(table, n)
  await expect(table.button('Дальше')).toBeVisible()
  expect((await savedIn(page))['read']).toMatchObject({ [`life/${n}`]: 1 })
})

test('З-12 подсказка и решение после пяти ошибок, справа от имени', async ({ open }) => {
  const page = await open({ hash: LIST, state: progressAt(3, 1), hurry })
  await start(page, 1)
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
  await expect(table.sheet.getByRole('heading', { name: 'Теперь попробуйте сами' })).toBeVisible()
  await expect(table.sheet.getByText('Решено 0 из 98')).toBeVisible()
  expect((await savedIn(page))['read'] ?? {}).not.toHaveProperty(['life/1'])
})

test('З-13 стрелки у номера ведут к соседним задачам, у сотни есть итог', async ({ open }) => {
  const done = lifeProblems.filter(({ n }) => n !== 12).map(({ n }) => `life/${n}`)
  const page = await open({ hash: LIST, state: readWith(done), hurry })
  await expect(cellOf(page, 12)).toBeChecked()
  await start(page)
  const table = new Table(page)
  await table.button('Предыдущая задача').click()
  await expect(numberOn(table, 11)).toBeVisible()
  await table.button('Следующая задача').click()
  await expect(numberOn(table, 12)).toBeVisible()
  await solve(table, 12)
  await table.button('Итог сотни').click()
  await expect(table.sheet.getByRole('heading', { name: 'Сотня решена!' })).toBeVisible()
  await table.button('К списку задач').click()
  await expect(page.getByText('Решено 98 из 98')).toBeVisible()
})

test('З-13 решена первая сотня: дальше вторая', async ({ open }) => {
  const done = lifeProblems.filter(({ n }) => n <= 100 && n !== 12).map(({ n }) => `life/${n}`)
  const page = await open({ hash: LIST, state: readWith(done), hurry })
  await start(page)
  const table = new Table(page)
  await solve(table, 12)
  await table.button('Итог сотни').click()
  await table.button('Следующая сотня').click()
  await expect(numberOn(table, 103)).toBeVisible()
  await solve(table, 103)
  await expect(table.sheet.getByText('Решено 1 из 93')).toBeVisible()
})

test('З-14 на месте 63-й заглушка с объяснением, после 62-й идёт 64-я', async ({ open }) => {
  const done = Array.from({ length: 61 }, (_, i) => `life/${i + 1}`)
  const page = await open({ hash: LIST, state: readWith(done), hurry })
  const gaps = hundredOf(page, 1).getByRole('button', { name: /Задачи пока нет/ })
  await expect(gaps).toHaveText(['63', '85'])
  const why = page.getByRole('status').getByText('не смогла надёжно проверить ответ')
  await gaps.first().hover()
  await expect(why).toBeInViewport({ ratio: 1 })
  await page.mouse.move(0, 0)
  await expect(why).toHaveCount(0)
  await expect(cellOf(page, 63)).toHaveCount(0)
  await start(page)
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
    await start(page)
    const table = new Table(page)
    await expect(numberOn(table, 1)).toBeInViewport({ ratio: 1 })
    expect(await isWide(page)).toBe(false)
  })

test('З-15 второй сборник: своя карточка, своя отметка, ссылка на страницу задачи', async ({ open }) => {
  const page = await open({ hash: 'drills', state: progressAt(3, 1), hurry })
  await page.getByRole('button', { name: 'Убить или спасти' }).click()
  await expect(page).toHaveURL(/drills\/life\/senseis$/)
  await expect(page.getByRole('link', { name: 'Sensei’s Library' })).toHaveAttribute(
    'href',
    lifeBooks.senseis[0]!.source!,
  )
  // Весь сборник одной таблицей, хотя задач больше сотни.
  await expect(page.getByRole('radiogroup')).toHaveCount(1)
  await expect(page.getByRole('radio')).toHaveCount(lifeBooks.senseis.length)
  expect(await isWide(page)).toBe(false)
  await page.getByRole('button', { name: 'Решать' }).click()
  const table = new Table(page)
  await solve(table, 1, await loadLifeAnswers('senseis'))
  await expect(table.button('Дальше')).toBeVisible()
  const { read } = (await savedIn(page)) as unknown as { read: Record<string, number> }
  expect(read).toHaveProperty(['life-sl/1'])
  expect(read).not.toHaveProperty(['life/1'])
})

test('З-16 практика на тропе: задачи подряд, пропустить нельзя, после неё следующий шаг', async ({
  open,
}) => {
  const stop = route.find((step) => step.kind === 'tasks' && step.practice)!
  if (stop.kind !== 'tasks') return
  const done = Object.fromEntries(
    route
      .slice(0, route.indexOf(stop))
      .flatMap(({ id }) => [id, `talk-${id}`])
      .map((id) => [id, 1]),
  )
  const page = await open({ hash: 'trail', state: { ...progressAt(3, 1), done }, hurry })
  await page.locator(`[data-step="${stop.id}"]`).getByRole('button').click()
  const card = page.getByRole('main').getByRole('dialog')
  await expect(card.getByRole('button', { name: 'Решать' })).toBeVisible()
  await expect(card.getByRole('button', { name: 'Пропустить и идти дальше' })).toHaveCount(0)
  await card.getByRole('button', { name: 'Решать' }).click()
  const table = new Table(page)
  for (const [i, name] of stop.tasks.entries()) {
    const { book, n } = lifeByName(name)!
    await expect(table.sheet.getByText(`${i + 1} из ${stop.tasks.length}`, { exact: true })).toBeVisible()
    await solve(table, n, await loadLifeAnswers(book))
    await table.button('Дальше').click()
  }
  await expect(table.sheet.getByRole('heading', { name: 'Практика решена' })).toBeVisible()
  expect((await savedIn(page))['done']).toHaveProperty([stop.id])
})
