// Замечания хозяина 153–182: задачи с разобранной ошибкой, справочник, сводка главы, вид стола.
import type { Page } from '@playwright/test'
import { problemSteps } from '../../packages/content/src/index.ts'
import { solveProblem } from '../support/drills.ts'
import { expect, type Open, test } from '../support/fixtures.ts'
import { progressAt, ROUTE } from '../support/states.ts'
import { Table } from '../support/table.ts'
import { before, column, main } from '../support/trail.ts'

const after = (lesson: string) => ROUTE[ROUTE.indexOf(lesson) + 1]!
const FAR = progressAt(ROUTE.length, 1)
/** Открывает задачи урока с его ветки. */
async function openProblems(open: Open, lesson: string, done: string[] = []): Promise<Table> {
  const page = await open({ state: before(after('1.18'), done), hurry: 8 })
  await page.setViewportSize({ width: 1440, height: 900 })
  await column(page).getByRole('button', { name: 'Решать' }).click()
  const table = new Table(page)
  await expect(table.sheet).toContainText(problemSteps(lesson)[0]!.task!.split('. ').at(-1)!)
  return table
}

test('156: ход, от которого три камня попадают в атари, доигрывают и объясняют', async ({ open }) => {
  const table = await openProblems(open, '1.17')
  const [step] = problemSteps('1.17')
  await table.tap(step!.wrong![0]!.line[0]!.slice(1))
  await expect(table.sheet).toContainText('Три ваших камня в атари.')
  await solveProblem(table, '1.17', 0)
  await expect(table.sheet).toContainText('Второй глаз сопернику уже не построить.')
})

test('157, 158: группу доигрывают до двух глаз, а жертву не в том порядке наказывают', async ({ open }) => {
  const table = await openProblems(open, '1.18', ['drill-1.17'])
  for (const i of [0, 1, 2]) {
    await solveProblem(table, '1.18', i)
    await expect(table.sheet).toContainText(problemSteps('1.18')[i]!.explanation!)
    await table.button('Дальше').click()
  }
  await table.tap(problemSteps('1.18')[3]!.line[2]!.slice(1))
  await expect(table.sheet).toContainText('Соперник первым занял место жертвы')
  await solveProblem(table, '1.18', 3)
  await expect(table.sheet).toContainText('Порядок важен')
})

const cardWidth = (page: Page) =>
  main(page)
    .locator('[data-card]')
    .first()
    .evaluate((card) => card.firstElementChild!.clientWidth)
test('159: доски памятки растут, пока есть место, и не вылезают со страницы', async ({ open, page }) => {
  await page.setViewportSize({ width: 1920, height: 911 })
  await open({ hash: 'book/manual/r-groups', state: FAR })
  await expect.poll(() => cardWidth(page)).toBeGreaterThan(150)
  const low = await main(page)
    .locator('[data-card]')
    .evaluateAll((cards) => Math.max(...cards.map((card) => card.getBoundingClientRect().bottom)))
  expect(low).toBeLessThan(840)
})

test('165: верный ход и ошибку в памятке отмечают галочка и крестик', async ({ open, page }) => {
  await page.setViewportSize({ width: 1920, height: 911 })
  await open({ hash: 'book/manual/r-shape', state: FAR })
  const cards = main(page).locator('[data-card]')
  await expect(cards.getByRole('img', { name: 'Так', exact: true })).toHaveCount(3)
  await expect(cards.getByRole('img', { name: 'Не так', exact: true })).toHaveCount(3)
  await expect(cards.filter({ hasText: /Так:/ })).toHaveCount(0)
})

for (const height of [911, 800, 720])
  test(`167: сводка главы у ворот помещается целиком, высота ${height}`, async ({ open, page }) => {
    await page.setViewportSize({ width: 1920, height })
    await open({ hash: 'trail/market', state: before(after('1.18')) })
    const ring = main(page)
      .getByRole('button', { name: /^Глава пройдена на \d+ %$/ })
      .last()
    await ring.scrollIntoViewIfNeeded()
    await ring.click()
    const list = main(page).getByRole('dialog', { name: 'Сводка главы' })
    await expect(list.getByRole('listitem')).toHaveCount(5)
    await expect(list).not.toContainText(/Справочник|Повторить ошибки/)
    expect(await list.evaluate((box) => box.scrollHeight - box.clientHeight)).toBe(0)
  })

test('172: Нао первый в общем ряду соперников', async ({ open }) => {
  const page = await open({ hash: 'play', state: FAR })
  const rivals = main(page).getByRole('radiogroup', { name: 'Соперник' }).getByRole('radio')
  await expect(rivals.first()).toContainText('Нао')
  const [nao, other] = [(await rivals.first().boundingBox())!, (await rivals.nth(1).boundingBox())!]
  expect(Math.round(nao.width)).toBe(Math.round(other.width))
  expect(Math.round(nao.y)).toBe(Math.round(other.y))
})

test('153: стол меняет и цвета приложения, доска и камни на одной вкладке', async ({ open }) => {
  const page = await open({ hash: 'me/studio', state: FAR })
  const color = () =>
    page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--cloth').trim())
  const was = await color()
  await main(page).getByRole('radiogroup', { name: 'Стол' }).getByRole('radio', { name: 'Причал' }).click()
  await expect.poll(color).not.toBe(was)
  await main(page).getByRole('tab', { name: 'Доска и камни' }).click()
  for (const name of ['Доска', 'Камни'])
    await expect(main(page).getByRole('radiogroup', { name, exact: true })).toBeVisible()
})
