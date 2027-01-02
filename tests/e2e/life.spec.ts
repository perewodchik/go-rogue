// Сборник «Жизнь и смерть»: ответы белых, ошибка до конца, подсказка, шаг к соседней.
import type { Page } from '@playwright/test'
import { lifeBooks, lifeByName, loadLifeAnswers, route } from '../../packages/content/src/index.ts'
import { expect, test } from '../support/fixtures.ts'
import { answers, awaitTurn, solve } from '../support/life.ts'
import { savedIn } from '../support/start.ts'
import { progressAt } from '../support/states.ts'
import { Table } from '../support/table.ts'

const hurry = 8
const LIST = 'drills/life'
const lifeProblems = lifeBooks.cho
const hasLife = (n: number) => lifeProblems.some((own) => own.n === n)
const readWith = (keys: string[]) => ({
  ...progressAt(3, 1),
  read: Object.fromEntries(keys.map((key) => [key, 1])),
})

/** Ошибка, после которой ещё можно играть. */
const mistakeOf = (n: number) =>
  Object.entries(answers.get(n)?.[0] ?? {})
    .find(([points, { good, next, reply }]) => !good && reply && next !== undefined && points !== 'else')?.[0]
    .split(' ')[0]
/** Номер задачи справа от имени. */
const numberOn = (table: Table, n: number) => table.sheet.getByText(`Задача ${n}`, { exact: true })
const card = (page: Page, n: number) =>
  page.getByRole('main').getByRole('button', { name: new RegExp(`^Задача ${n}\\.`) })
/** Листает до секции, где стоит этот номер. */
async function turnTo(page: Page, n: number): Promise<void> {
  const first = Math.floor((n - 1) / 25) * 25 + 1
  await page.getByRole('button', { name: `Часть ${Math.ceil(n / 100)}`, exact: true }).click()
  await page.getByRole('button', { name: `Задачи ${first}–${first + 24}` }).click()
}
async function start(page: Page, n: number): Promise<void> {
  await turnTo(page, n)
  await card(page, n).click()
}
const isWide = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)

test('З-10 девять частей, в каждой секции задачи стоят под своими номерами', async ({ open }) => {
  const page = await open({ hash: LIST, state: progressAt(3, 1) })
  await expect(page.getByText(`Решено 0 из ${lifeProblems.length}`)).toBeVisible()
  await expect(page.getByRole('navigation', { name: 'Части' }).getByRole('button')).toHaveCount(9)
  for (const first of [1, 126, 476, 876]) {
    await turnTo(page, first)
    const own = Array.from({ length: 25 }, (_, i) => first + i)
    await expect(page.getByRole('main').getByRole('listitem')).toHaveText(own.map((n) => `${n}`))
    await expect(page.getByRole('button', { name: /Задачи пока нет|Этой задачи нет/ })).toHaveCount(
      own.filter((n) => !hasLife(n)).length,
    )
  }
})

test('З-11 решена: отметка, счёт секции и следующая задача', async ({ open }) => {
  const page = await open({ hash: LIST, state: progressAt(3, 1), hurry })
  await page.getByRole('button', { name: 'Начать' }).click()
  const table = new Table(page)
  await solve(table, 1)
  await expect(table.sheet.getByText('Решено 1 из 25')).toBeVisible()
  await table.button('Дальше').click()
  await expect(numberOn(table, 2)).toBeVisible()
  expect((await savedIn(page))['read']).toMatchObject({ 'life/1': 1 })
  await page.getByRole('button', { name: 'Список' }).click()
  await expect(card(page, 1)).toHaveAccessibleName(/Решена$/)
  await expect(card(page, 2)).toHaveAccessibleName(/(чёрных|белых|камни)$/)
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
  await expect(table.sheet.getByText('Решено 0 из 25')).toBeVisible()
  expect((await savedIn(page))['read'] ?? {}).not.toHaveProperty(['life/1'])
})

test('З-13 стрелки у номера ведут к соседним задачам, у последней задачи итог', async ({ open }) => {
  const done = lifeProblems.filter(({ n }) => n !== 12).map(({ n }) => `life/${n}`)
  const page = await open({ hash: LIST, state: readWith(done), hurry })
  await start(page, 12)
  const table = new Table(page)
  await table.button('Предыдущая задача').click()
  await expect(numberOn(table, 11)).toBeVisible()
  await table.button('Следующая задача').click()
  await expect(numberOn(table, 12)).toBeVisible()
  await solve(table, 12)
  await table.button('Посмотреть итог').click()
  await expect(table.sheet.getByRole('heading', { name: 'Часть 1 решена!' })).toBeVisible()
  await table.button('К списку задач').click()
  const all = lifeProblems.length
  await expect(page.getByText(`Решено ${all} из ${all}`)).toBeVisible()
})

test('З-14 на месте недостающей заглушка с объяснением, шаг её перескакивает', async ({ open }) => {
  const gap = lifeProblems.find(({ n }) => !hasLife(n + 1) && hasLife(n + 2))!.n + 1
  const done = lifeProblems.filter(({ n }) => n < gap - 1).map(({ n }) => `life/${n}`)
  const page = await open({ hash: LIST, state: readWith(done), hurry })
  await turnTo(page, gap)
  const stub = card(page, gap)
  const why = page.getByText('не смогла надёжно проверить ответ')
  await stub.hover()
  await expect(why).toBeInViewport({ ratio: 1 })
  await page.mouse.move(0, 0)
  await expect(why).toHaveCount(0)
  await start(page, gap - 1)
  const table = new Table(page)
  await solve(table, gap - 1)
  await table.button('Дальше').click()
  await expect(numberOn(table, gap + 1)).toBeVisible()
  await table.button('Предыдущая задача').click()
  await expect(numberOn(table, gap - 1)).toBeVisible()
})

for (const [width, height] of [
  [1366, 768],
  [390, 844],
] as const)
  test(`З-10 список и задача помещаются в ${width}×${height}`, async ({ open }) => {
    const page = await open({ hash: LIST, state: progressAt(3, 1), hurry })
    await page.setViewportSize({ width, height })
    expect(await isWide(page)).toBe(false)
    await start(page, 1)
    const table = new Table(page)
    await expect(numberOn(table, 1)).toBeInViewport({ ratio: 1 })
    expect(await isWide(page)).toBe(false)
  })

test('З-15 второй сборник: своя карточка, своя отметка', async ({ open }) => {
  const page = await open({ hash: 'drills', state: progressAt(3, 1), hurry })
  await page.getByRole('button', { name: 'Убить или спасти' }).click()
  await expect(page).toHaveURL(/drills\/life\/senseis$/)
  await expect(page.getByRole('navigation', { name: 'Части' }).getByRole('button')).toHaveCount(2)
  await expect(page.getByText(`Решено 0 из ${lifeBooks.senseis.length}`)).toBeVisible()
  expect(await isWide(page)).toBe(false)
  await page.getByRole('button', { name: 'Начать' }).click()
  const table = new Table(page)
  await solve(table, 1, await loadLifeAnswers('senseis'))
  await expect(table.sheet.getByRole('link', { name: 'Sensei’s Library' })).toHaveAttribute(
    'href',
    lifeBooks.senseis[0]!.source!,
  )
  const { read } = (await savedIn(page)) as unknown as { read: Record<string, number> }
  // Номер на экране это место по сложности, отметка хранится под постоянным ключом.
  expect(read).toHaveProperty([`life-sl/${lifeBooks.senseis[0]!.key}`])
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
    await expect(table.sheet.getByRole('img', { name: `Шаг ${i + 1} из ${stop.tasks.length}` })).toBeVisible()
    await solve(table, n, await loadLifeAnswers(book))
    await table.button('Дальше').click()
  }
  await expect(table.sheet.getByRole('heading', { name: 'Практика решена' })).toBeVisible()
  expect((await savedIn(page))['done']).toHaveProperty([stop.id])
})
