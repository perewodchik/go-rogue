// Урок: по кружкам к пройденным шагам, повтор, счёт двумя способами, указатель над столом.
import type { Page } from '@playwright/test'
import { route } from '@tropa/content'
import { expect, type Open, test } from '../support/fixtures.ts'
import { lessonOf } from '../support/lessons.ts'
import { passSteps, savedIn, startStep, stepStone } from '../support/start.ts'
import { progressAt, ROUTE } from '../support/states.ts'
import { Table } from '../support/table.ts'

const at = (table: Table, i: number) => table.sheet.getByRole('group', { name: new RegExp(`^Шаг ${i} из`) })
const dot = (table: Table, i: number) => table.button(new RegExp(`^Шаг ${i} из`))
const ONWARD = { name: 'Дальше', exact: true }

test('по кружкам возвращаются к пройденным шагам, вперёд не забежать, решённое не пропадает', async ({
  open,
}) => {
  const page = await startStep(open, '0.02')
  const table = new Table(page)
  await expect(at(table, 1)).toBeVisible()
  await expect(table.button(/^Шаг/)).toHaveCount(0)
  await passSteps(table, '0.02', 0, 4)
  await expect(at(table, 5)).toBeVisible()
  await expect(table.button(/^Шаг/)).toHaveCount(4)
  await dot(table, 4).click()
  // Решённый шаг: видно ответ, можно идти дальше или решить снова.
  await expect(at(table, 4)).toBeVisible()
  await expect(table.sheet.getByText('Этот шаг вы уже решили.')).toBeVisible()
  await table.button('Решить ещё раз').click()
  await table.myTurn()
  await table.tap('aa')
  await expect(table.sheet.getByText(/^Соперник (отвечает сюда|занял важный пункт)/)).toBeVisible()
  await dot(table, 1).click()
  await expect(at(table, 1)).toBeVisible()
  // Вперёд можно, но не дальше шага, до которого уже дошли.
  await expect(table.button(/^Шаг/)).toHaveCount(4)
  await dot(table, 3).click()
  await expect(at(table, 3)).toBeVisible()
  await table.sheet.getByRole('button', ONWARD).click()
  await table.sheet.getByRole('button', ONWARD).click()
  await passSteps(table, '0.02', 4)
  await expect(table.sheet.getByRole('heading', { name: 'Урок пройден' })).toBeVisible()
  expect((await savedIn(page))['fix'] ?? []).toEqual([])
})

test('на уроке ошибок не считаем: ни в итоге, ни на повторение', async ({ open }) => {
  const page = await startStep(open, '0.02')
  const table = new Table(page)
  await passSteps(table, '0.02', 0, 3)
  await table.myTurn()
  await table.tap('aa')
  await expect(table.sheet.getByText(/^Соперник (отвечает сюда|занял важный пункт)/)).toBeVisible()
  await page.keyboard.press('Backspace')
  await expect(at(table, 3)).toBeVisible()
  await table.sheet.getByRole('button', ONWARD).click()
  await passSteps(table, '0.02', 3)
  await expect(table.sheet.getByRole('heading', { name: 'Урок пройден' })).toBeVisible()
  await expect(table.sheet.getByText(/ошиб|с первого раза/i)).toHaveCount(0)
  const saved = await savedIn(page)
  expect(saved['fix'] ?? []).toEqual([])
  expect(saved['skill']).toHaveProperty(['atari', 'ok', '0.02:3'])
})

test('Замечания 18 и 21: после урока его можно пройти заново, справочник не спорит с «Дальше»', async ({
  open,
}) => {
  // У урока с веткой вторая кнопка пропускает её, поэтому берём урок без ветки.
  const page = await startStep(open, '0.03')
  const table = new Table(page)
  await passSteps(table, '0.03', 0)
  await expect(table.sheet.getByRole('heading', { name: 'Урок пройден' })).toBeVisible()
  const height = async (name: string | RegExp) => (await table.button(name).boundingBox())!.height
  expect(await height('Страница справочника')).toBeLessThan(await height(/^Дальше: /))
  await expect(table.button(/^Дальше: /).locator('svg')).toBeVisible()
  await table.button('Пройти заново').click()
  await expect(at(table, 1)).toBeVisible()
  await expect(table.sheet.getByRole('heading', { name: 'Урок пройден' })).toHaveCount(0)
  expect((await savedIn(page))['done']).toHaveProperty(['0.03'])
})

test('на телефоне кружок под пальцем, кнопки «Назад» нет', async ({ open, page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await startStep(open, '0.02')
  const table = new Table(page)
  await passSteps(table, '0.02', 0, 1)
  await expect(at(table, 2)).toBeVisible()
  await expect(table.button('Назад')).toHaveCount(0)
  const box = (await dot(table, 1).boundingBox())!
  expect(box.width).toBeGreaterThanOrEqual(20)
  // Нажали чуть выше кружка: он всё равно понял.
  await page.mouse.click(box.x + box.width / 2, box.y - 8)
  await expect(at(table, 1)).toBeVisible()
})

test('Замечание 24: счёт по территории и по площади складывается из видимых чисел', async ({ open }) => {
  const page = await startStep(open, '0.08')
  const table = new Table(page)
  const row = (i: number) => table.sheet.getByRole('row').nth(i)
  await expect(row(1)).toHaveText(/Чёрные\s*19\s*4\s*23$/)
  await expect(row(2)).toHaveText(/Белые\s*13\s*4\s*17$/)
  await table.sheet.getByRole('radio', { name: 'Площадь' }).click()
  await expect(row(1)).toHaveText(/Чёрные\s*19\s*25\s*44$/)
  await expect(row(2)).toHaveText(/Белые\s*13\s*24\s*37$/)
  await table.sheet.getByRole('button', ONWARD).click()
  // Пока спрашивают, кто выиграл, итог не подсказан.
  await expect(row(2)).toHaveText(/Белые\s*13\s*4\s*5,5\s*\?$/)
  const { opts, right } = lessonOf('0.08').steps[1]!
  await table.button(opts![right!]!).click()
  await expect(row(2)).toHaveText(/22,5$/)
})

const cursorAt = (page: Page, x: number, y: number) =>
  page.evaluate(([x, y]) => getComputedStyle(document.elementFromPoint(x!, y!)!).cursor, [x, y])

test('Замечание 23: рука только там, где можно нажать', async ({ open, page }) => {
  await page.setViewportSize({ width: 1920, height: 911 })
  await startStep(open, '0.04')
  const table = new Table(page)
  await table.myTurn()
  const sheet = (await table.sheet.boundingBox())!
  const over = async (x: number, y: number) => {
    await page.mouse.move(x, y)
    return cursorAt(page, x, y)
  }
  // Над листом, под листом и на скатерти нажимать не на что.
  expect(await over(sheet.x + sheet.width / 2, sheet.y / 2)).not.toBe('pointer')
  expect(await over(sheet.x + sheet.width / 2, sheet.y + sheet.height + 60)).not.toBe('pointer')
  expect(await over(250, 450)).not.toBe('pointer')
  // На доске рука есть у пустых пунктов, у занятых её нет.
  const { b, w } = lessonOf('0.04').steps[0]!.d
  const taken = new Set([...b, ...w])
  // Доска 13×13 на этом экране: первые линии в 436 и 90 пикселях, шаг 59.
  for (const [column, letter] of [...'abcdefghijklm'].entries()) {
    const isHand = (await over(436 + column * 59, 90 + 6 * 59)) === 'pointer'
    expect(isHand, `${letter}g`).toBe(!taken.has(`${letter}g`))
  }
})

test.describe('Замечание 37: повторённый урок', () => {
  const again = async (open: Open, id = '2.03') => {
    const state = progressAt(ROUTE.length, 1)
    const done = Object.fromEntries(route.map(({ id }) => [id, 1]))
    const page = await open({ state: { ...state, done }, hash: 'trail/temple', hurry: 8 })
    await stepStone(page, id).click()
    await page.getByRole('dialog').first().getByRole('button').first().click()
    const table = new Table(page)
    await passSteps(table, id, 0)
    await expect(table.sheet.getByRole('heading', { name: 'Урок повторён' })).toBeVisible()
    return { page, table }
  }

  test('ведёт дальше, на тропу кнопка одна', async ({ open }) => {
    const { page, table } = await again(open)
    await expect(page.getByRole('button', { name: 'На тропу' })).toHaveCount(1)
    await table.sheet.locator('[data-main]').click()
    await expect(table.sheet.getByRole('heading', { name: 'Урок повторён' })).toHaveCount(0)
    await expect(at(table, 1)).toBeVisible()
  })

  test('дальше практика: открывается она, с первой задачи', async ({ open }) => {
    const { table } = await again(open, '2.02')
    await expect(table.button('Дальше: Главный пункт фигуры')).toBeVisible()
    await table.sheet.locator('[data-main]').click()
    await expect(table.sheet.getByText('1 из 5', { exact: true })).toBeVisible()
  })

  test('кнопка внизу одна, на ветку не зовёт', async ({ open }) => {
    const { table } = await again(open)
    await expect(table.button(/ветку|Задачи/)).toHaveCount(0)
    await expect(table.button('Страница справочника')).toBeVisible()
  })
})

test('Замечание 68: из итога урока возвращаются к шагам, и урок засчитан один раз', async ({ open }) => {
  const page = await startStep(open, '0.03')
  const table = new Table(page)
  const count = lessonOf('0.03').steps.length
  const end = table.sheet.getByRole('heading', { name: 'Урок пройден' })
  await passSteps(table, '0.03', 0)
  await expect(end).toBeVisible()
  await expect(table.button(/^Шаг/)).toHaveCount(count)
  await dot(table, 1).click()
  await expect(at(table, 1)).toBeVisible()
  // С любого шага можно сразу вернуться к последнему, а с него к итогу.
  await dot(table, count).click()
  await expect(at(table, count)).toBeVisible()
  await page.keyboard.press('Backspace')
  await expect(at(table, count - 1)).toBeVisible()
  await dot(table, count).click()
  await table.sheet.locator('[data-main]').click()
  await expect(end).toBeVisible()
})

test('Замечание 53: у способов счёта подписаны японские и китайские правила', async ({ open }) => {
  const page = await startStep(open, '0.08')
  const ways = new Table(page).sheet.getByRole('radiogroup', { name: 'Как считать' })
  await expect(ways.getByRole('radio', { name: 'Территория Японские правила' })).toBeChecked()
  await ways.getByRole('radio', { name: 'Площадь Китайские правила' }).click()
  await expect(ways.getByRole('radio', { name: 'Площадь Китайские правила' })).toBeChecked()
})

test('Замечание 54: подсветку территории выключают в «Виде», в уроке такого выбора нет', async ({ open }) => {
  const page = await startStep(open, '0.08')
  await page.getByRole('button', { name: 'Вид', exact: true }).click()
  await expect(page.getByRole('checkbox', { name: 'Стук камней' })).toBeVisible()
  await expect(page.getByRole('checkbox', { name: 'Подсветка территории' })).toHaveCount(0)
})

test('итог урока: приём на куске доски, а на телефоне на самой доске', async ({ open }) => {
  const page = await startStep(open, '1.09')
  const { sheet } = new Table(page)
  await passSteps(new Table(page), '1.09', 0)
  await expect(sheet.getByRole('heading', { name: 'Урок пройден' })).toBeVisible()
  await expect(sheet.getByText('Тигриная пасть и бамбук')).toBeVisible()
  const picture = sheet.locator('svg[viewBox="0 0 360 200"]')
  await expect(picture).toBeVisible()
  await page.setViewportSize({ width: 375, height: 812 })
  await expect(picture).toBeHidden()
})
