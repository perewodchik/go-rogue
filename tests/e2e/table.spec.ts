// За столом: ошибки, повтор показа, уход, вид, сцены сюжета.
import { target } from '../support/app.ts'
import { expect, test } from '../support/fixtures.ts'
import { lessonOf } from '../support/lessons.ts'
import { passSteps, savedIn, startStep } from '../support/start.ts'
import { Table } from '../support/table.ts'

test('У-4 У-6 неверный ход: видно почему, со второго раза обведён верный', async ({ open }) => {
  const page = await startStep(open, '0.02')
  const table = new Table(page)
  await passSteps(table, '0.02', 0, 3)
  await table.myTurn()
  await table.tap('aa')
  await expect(table.sheet.getByText('Задача пока не решена. Посмотрите ещё раз.')).toBeVisible()
  await table.tap('ee')
  await expect(table.sheet.getByText('Соперник занял важный пункт. Он обведён.')).toBeVisible()
  await passSteps(table, '0.02', 3)
  await expect(table.sheet.getByRole('heading', { name: 'Урок пройден' })).toBeVisible()
})

test('У-2 вариант мимо: остаётся вопрос и появляется пояснение', async ({ open }) => {
  const page = await startStep(open, '0.06')
  const table = new Table(page)
  if (target === 'new') {
    // Пока идёт показ, кнопки на месте, только не нажимаются.
    await expect(table.button('Дальше')).toBeDisabled()
    await expect(table.button('Показать ещё раз')).toBeDisabled()
    await expect(table.button('Показать ещё раз')).toBeEnabled()
  } else await expect(table.button('Показать ещё раз')).toBeVisible()
  await table.button('Показать ещё раз').click() // У-5
  if (target === 'new') await expect(table.button('Показать ещё раз')).toBeDisabled()
  else await expect(table.button('Показать ещё раз')).toBeHidden()
  await passSteps(table, '0.06', 0, 2)
  const { opts, right } = lessonOf('0.06').steps[2]!
  await table.button(opts![right ? 0 : 1]!).click()
  await expect(table.button(opts![right!]!)).toBeVisible()
  await table.button(opts![right!]!).click()
  await expect(table.sheet.getByText(/^Верно\. /)).toBeVisible()
})

test('У-7 итог урока ведёт сразу к следующему шагу', async ({ open }) => {
  const page = await startStep(open, '0.02')
  const table = new Table(page)
  await passSteps(table, '0.02', 0)
  await table.button(/^Дальше: /).click()
  await expect(table.sheet.getByRole(target === 'new' ? 'group' : 'img', { name: /^Шаг 1 из/ })).toBeVisible()
  await expect(table.sheet.getByRole('heading', { name: 'Урок пройден' })).toBeHidden()
})

test('Д-9 уход посреди показа ничего не засчитывает', async ({ open }) => {
  const page = await startStep(open, '0.06', 1)
  await page.getByRole('button', { name: 'На тропу' }).click()
  await expect(page.getByRole('application')).toBeHidden()
  await page.waitForTimeout(1500)
  expect((await savedIn(page))['done']).not.toHaveProperty(['0.06'])
  await page
    .getByRole('button', { name: /Следующий шаг/ })
    .first()
    .click()
  await page.getByRole('dialog').first().getByRole('button').first().click()
  await page.getByRole('application').waitFor()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('application')).toBeHidden()
})

test('Д-2 Д-7 вид меняется посреди урока, урок идёт дальше', async ({ open }) => {
  const page = await startStep(open, '0.02')
  const table = new Table(page)
  await passSteps(table, '0.02', 0, 1)
  const look = page.getByRole('button', { name: 'Вид', exact: true })
  await look.click()
  await page.getByRole('radio', { name: /Причал/ }).click()
  await page.getByRole('tab', { name: 'Доска' }).click()
  await page.getByRole('radio').last().click()
  await page.getByRole('checkbox', { name: 'Координаты на доске' }).check({ force: true })
  await page.keyboard.press('Escape')
  await expect(look).toHaveAttribute('aria-expanded', 'false')
  const { set } = (await savedIn(page)) as unknown as { set: Record<string, unknown> }
  expect(set).toMatchObject({ scene: 'port', coords: true })
  expect(set['board']).not.toBe('kaya')
  await passSteps(table, '0.02', 1)
  await expect(table.sheet.getByRole('heading', { name: 'Урок пройден' })).toBeVisible()
})

test('Д-4 диктор называет пункт и камень на нём', async ({ open }) => {
  test.skip(target === 'old', 'в прототипе диктор слышал только название доски')
  const page = await startStep(open, '0.02')
  const table = new Table(page)
  await table.myTurn()
  await table.board.press('ArrowUp')
  await expect(page.getByText(/^[A-T]\d+, (пусто|чёрный камень|белый камень)$/)).toHaveCount(1)
})

test('С-3 «Я уже играю» открывает тропу до выбранного уровня', async ({ open }) => {
  const page = await startStep(open, 'st-arrive')
  const next = page.getByRole('button', { name: 'Дальше', exact: true })
  while (await next.isVisible()) await next.click()
  await page.getByRole('button', { name: 'Я уже играю в го.' }).click()
  await next.click()
  await page.getByRole('button', { name: 'Увереннее новичка, около 20 кю.' }).click()
  await next.click()
  while (await next.isVisible()) await next.click()
  await page.getByRole('button', { name: 'В путь' }).click()
  await expect.poll(async () => (await savedIn(page))['skip']).toBe('tea')
  expect((await savedIn(page))['done']).toHaveProperty(['0.20'])
  expect((await savedIn(page))['done']).not.toHaveProperty(['goro'])
})

test('С-4 сцену можно пропустить, а Escape её не засчитывает', async ({ open }) => {
  const page = await startStep(open, 'st-nao')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: 'Пропустить' })).toBeHidden()
  expect((await savedIn(page))['done']).not.toHaveProperty(['st-nao'])
  await page
    .getByRole('button', { name: /Следующий шаг/ })
    .first()
    .click()
  await page.getByRole('dialog').first().getByRole('button').first().click()
  await page.getByRole('button', { name: 'Пропустить' }).click()
  await expect.poll(async () => (await savedIn(page))['done']).toHaveProperty(['st-nao'])
})
