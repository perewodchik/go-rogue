// Замечания владельца к тропе: ветка как следующий шаг, список районов под названием, записки соперника.
import type { Page } from '@playwright/test'
import { disguise } from '../../apps/web/src/features/lesson/exercises.ts'
import { exerciseOf } from '../../apps/web/src/model/skills/exercise-of.ts'
import { refOf, route } from '../../packages/content/src/index.ts'
import { NOW } from '../support/browser.ts'
import { expect, test } from '../support/fixtures.ts'
import { asShown } from '../support/lessons.ts'
import { passSteps, savedIn, startStep } from '../support/start.ts'
import { progressAt, ROUTE } from '../support/states.ts'
import { passStep, solveStep, Table } from '../support/table.ts'

const before = (id: string, done: string[] = [], extra = {}) => {
  const state = progressAt(ROUTE.indexOf(id), 1)
  const marks = Object.fromEntries(done.map((one) => [one, 1]))
  // Задачи и страницы, которые заготовка раздаёт сама, здесь мешают.
  const own = Object.fromEntries(
    Object.entries(state.done).filter(([key]) => ROUTE.includes(key) || key.startsWith('set-')),
  )
  return { ...state, fix: [], read: {}, notes: [], ...extra, done: { ...own, ...marks } }
}
const CORNER = { x0: 0, y0: 0 }
/** Первый камень с задачами. */
const stone = route.find((step) => step.kind === 'tasks')!
const untilStone = () => {
  const { 'set-tea-1': _, ...done } = before('0.05').done
  return done
}
/** Задача камня, какой её покажут: место и цвета зависят от времени. */
const shownTask = (name: string, more: number) =>
  asShown(disguise(exerciseOf(refOf(name))!, (NOW % 97) + more))
const main = (page: Page) => page.getByRole('main')
const next = (page: Page) => main(page).locator('[data-now]').getByRole('button')
const column = (page: Page) => main(page).getByRole('complementary').filter({ hasText: 'Следующий шаг' })

test('29: после урока с веткой следующим зовёт её первый невыполненный пункт', async ({ open }) => {
  const page = await open({ state: before('mika', ['drill-0.09']) })
  await page.setViewportSize({ width: 1440, height: 900 })
  await expect(next(page)).toHaveCount(1)
  await expect(next(page)).toHaveAccessibleName(/Двойное атари\. Следующий шаг$/)
  await expect(column(page).getByRole('heading')).toHaveText('Двойное атари')
  await expect(main(page).getByRole('button', { name: /^Целая партия\. Дальше по дороге/ })).toBeVisible()
  await column(page).getByRole('button', { name: 'Решать' }).click()
  await expect(new Table(page).sheet).toBeVisible()
})

test('29: ветку можно пропустить, и к ней больше не зовут', async ({ open }) => {
  const page = await open({ state: before('0.03') })
  await page.setViewportSize({ width: 1440, height: 900 })
  await column(page).getByRole('button', { name: 'Пропустить и идти дальше' }).click()
  await expect(new Table(page).sheet).toBeVisible()
  expect((await savedIn(page))['done']).toHaveProperty(['skip-0.02'], 1)
  await page.getByRole('button', { name: 'На тропу' }).click()
  await expect(next(page)).toHaveAccessibleName(/Следующий шаг$/)
  await expect(main(page).locator('[data-step="0.03"][data-now]')).toHaveCount(1)
})

test('29: на телефоне пропуск лежит в карточке ветки', async ({ open }) => {
  const page = await open({ state: before('0.03') })
  await page.setViewportSize({ width: 390, height: 844 })
  await next(page).click()
  await main(page).getByRole('dialog').getByRole('button', { name: 'Пропустить и идти дальше' }).click()
  await expect(new Table(page).sheet).toBeVisible()
})

test('29: со страницы ветки уходим в книгу', async ({ open }) => {
  const page = await open({ state: before('goro') })
  await page.setViewportSize({ width: 1440, height: 900 })
  await column(page).getByRole('button', { name: 'Открыть учебник' }).click()
  await expect(page).toHaveURL(/#book\/manual\/words/)
})

test('29: прочитанная страница засчитана, зовёт следующий шаг', async ({ open }) => {
  const page = await open({ state: before('goro', [], { read: { 'manual/words': 1 } }) })
  await expect(main(page).locator('[data-step="goro"][data-now]')).toHaveCount(1)
})

test('конец урока ведёт дальше по дороге, мимо ветки', async ({ open }) => {
  const page = await startStep(open, '0.02')
  const table = new Table(page)
  await passSteps(table, '0.02', 0)
  await expect(table.button(/^Дальше: /)).toBeVisible()
  await expect(table.button('Пропустить и идти дальше')).toHaveCount(0)
  await table.button(/^Дальше: /).click()
  await expect(table.sheet.getByRole('group', { name: /^Шаг 1 из/ })).toBeVisible()
})

test('8: название района открывает список всех районов', async ({ open, page }) => {
  // Сначала размер: пока дорога перекладывается, список закрывается сам.
  await page.setViewportSize({ width: 390, height: 844 })
  await open({ state: before('0.07') })
  const title = main(page).getByRole('heading', { level: 1 })
  const opener = title.getByRole('button')
  const list = main(page).getByRole('dialog', { name: 'Дорога в столицу' })
  await main(page).evaluate((element) => element.scrollTo(0, 0))
  await expect(title).toHaveText('Чайная у станции')
  await opener.press('Enter')
  await expect(opener).toHaveAttribute('aria-expanded', 'true')
  await expect(list.getByRole('button')).toHaveCount(7)
  await expect(list.getByRole('button', { name: /Чайная у станции/ })).toBeFocused()
  await expect(list).toContainText('10 из 22 уроков')
  await page.keyboard.press('ArrowDown')
  await expect(list.getByRole('button', { name: /Старый рынок/ })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(list).toBeHidden()
  await expect(opener).toBeFocused()
  await opener.click()
  await page.mouse.click(195, 700)
  await expect(list).toBeHidden()
  await opener.click()
  await page.mouse.click(12, 40)
  await expect(list).toBeHidden()
  await opener.click()
  // Так ведёт себя iPhone: между касанием и нажатием фокус получает вся страница.
  await opener.dispatchEvent('pointerdown')
  await main(page).evaluate((element: HTMLElement) => element.focus())
  await expect(list).toBeVisible()
  await opener.dispatchEvent('click')
  await expect(list).toBeHidden()
  await opener.click()
  await list.getByRole('button', { name: /Порт/ }).click()
  await expect(title).toHaveText('Порт')
  await expect(main(page).getByRole('button', { name: 'Горная школа', exact: true })).toHaveCount(0)
  await expect(list).toBeHidden()
})

test('19: записки соперника считаются под портретом и лежат в его карточке', async ({ open }) => {
  const page = await open({ state: before('0.12', [], { notes: ['Чёрные и белые камни'] }) })
  const mika = main(page).locator('[data-step="mika"]').getByRole('button')
  await expect(mika).toHaveAccessibleName(/1 из 2 записок$/)
  await expect(main(page).getByText('Записки Мики')).toHaveCount(0)
  await mika.click()
  const card = main(page).getByRole('dialog')
  await expect(card).toContainText('Новую дают за победу.')
  await card.getByRole('button', { name: 'Чёрные и белые камни' }).click()
  await expect(page).toHaveURL(/#book\//)
})

test('5 и 7: на тропе ничего не выделяется, совета об умении нет', async ({ open }) => {
  const page = await open({ state: before('0.12', [], { fix: [{ lesson: '0.02', i: 1 }] }) })
  await page.setViewportSize({ width: 1440, height: 900 })
  await expect(main(page).getByText(/на повторение/)).toHaveCount(0)
  await expect(main(page).getByText(/Сначала шаг/)).toHaveCount(0)
  const board = main(page).getByText('Отработать три приёма')
  await expect(board).toHaveCSS('user-select', 'none')
  await expect(board).toHaveCSS('cursor', 'default')
})

test('стрелка к текущему шагу видна, только когда его не видно, и смотрит в его сторону', async ({
  open,
}) => {
  const page = await open({ state: before('0.12') })
  await page.setViewportSize({ width: 402, height: 780 })
  const stone = next(page)
  const arrow = main(page).locator('button[title]:not([aria-label^="Учебник"])').filter({ hasNotText: /./ })
  const scroll = (y: number) => main(page).evaluate((node, to) => node.scrollTo(0, to), y)
  const turned = () => arrow.locator('svg').evaluate((icon) => getComputedStyle(icon).transform)
  await expect(stone).toBeVisible()
  await scroll(0)
  await expect(arrow).toBeVisible()
  await expect.poll(turned).toBe('none')
  await scroll(99999)
  await expect(arrow).toBeVisible()
  await expect.poll(turned).toContain('-1')
  await arrow.click()
  await expect(stone).toBeInViewport()
  await expect(arrow).toHaveAttribute('hidden', '')
  const box = (await arrow.boundingBox())!
  expect([box.width, box.height]).toEqual([50, 50])
})

test('96, 99 и 129: номер урока в строке шагов, адрес переживает обновление, источники только в конце', async ({
  open,
}) => {
  const page = await open({ state: before('0.03'), hurry: 8 })
  await main(page).locator('[data-step="0.02"]').getByRole('button').click()
  const dialog = main(page).getByRole('dialog')
  await expect(dialog.getByText(/Capture|Sensei/)).toHaveCount(0)
  await dialog.getByRole('button').first().click()
  const table = new Table(page)
  await expect(table.sheet.getByRole('heading', { name: 'Захват' })).toBeVisible()
  await expect(table.sheet.locator('[title^="Урок "]')).toBeVisible()
  await expect(table.sheet.getByText(/Источники?:/)).toHaveCount(0)
  await expect(page).toHaveURL(/trail\/0\.02$/)
  await page.reload()
  await expect(table.sheet.getByRole('heading', { name: 'Захват' })).toBeVisible()
  await passSteps(table, '0.02', 0)
  await expect(table.sheet.getByText(/Источники?:/)).toBeVisible()
})

test('111: в сцене с тремя говорящими портреты не накладываются поверх друг друга', async ({ open }) => {
  const page = await open({ state: progressAt(100, 1), hash: 'trail/st-enso' })
  const faces = page.locator('main ~ div img')
  for (let i = 0; i < 4; i++) {
    const count = await faces.count()
    expect(count).toBeLessThanOrEqual(2)
    if (count === 2) {
      const [a, b] = [(await faces.nth(0).boundingBox())!, (await faces.nth(1).boundingBox())!]
      expect(Math.abs(a.x - b.x)).toBeGreaterThan(100)
    }
    const onward = page.getByRole('button', { name: /^(Дальше|В путь)$/ })
    if (!(await onward.isVisible())) break
    await onward.click()
  }
})

test('камень с задачами: ошибка возвращает задачу в конце, решённый камень закрывается', async ({ open }) => {
  const page = await open({ state: { ...before('0.05'), done: untilStone() }, hurry: 8 })
  await page.setViewportSize({ width: 1440, height: 900 })
  await expect(column(page).getByRole('heading')).toHaveText('Снять и не попасться')
  await column(page).getByRole('button', { name: 'Решать' }).click()
  const table = new Table(page)
  const steps = stone.tasks.map((name, i) => shownTask(name, i * 5))
  const count = (at: number, of: number) => table.sheet.getByRole('img', { name: `Шаг ${at} из ${of}` })
  await expect(count(1, 5)).toBeVisible()
  // Первую решаем с ошибкой: пункт в стороне от решения.
  await table.myTurn()
  const [first] = steps
  const taken = new Set([...first!.d.b, ...first!.d.w, ...first!.d.v.map((move) => move.slice(1))])
  const wrong = ['aa', 'ea', 'ae', 'ee', 'ca', 'ac'].find((point) => !taken.has(point))!
  await table.tap(wrong)
  await expect(table.button('Решать')).toHaveCount(0)
  // Соперник отвечает на ошибку, потом доска возвращается: до этого ходы не принимают.
  const again = table.sheet.getByText('В конце решите её ещё раз.')
  await expect(async () => {
    if (!(await again.isVisible())) await solveStep(table, first!, CORNER)
    await expect(again).toBeVisible({ timeout: 500 })
  }).toPass()
  await table.button('Дальше').click()
  for (const step of steps.slice(1)) await passStep(table, step, CORNER)
  await expect(count(6, 6)).toBeVisible()
  await passStep(table, shownTask(stone.tasks[0]!, 15), CORNER)
  await expect(table.sheet.getByRole('heading', { name: 'Все задачи решены' })).toBeVisible()
  await expect(table.sheet).toContainText('С первого раза 4 из 5')
  await table.button('На тропу').click()
  expect((await savedIn(page))['done']).toHaveProperty(['set-tea-1'], 1)
  expect((await savedIn(page))['fix']).toEqual([])
  await expect(main(page).locator('[data-step="0.05"][data-now]')).toHaveCount(1)
})

test('камень с задачами можно пропустить, а потом вернуться', async ({ open }) => {
  const page = await open({ state: { ...before('0.05'), done: untilStone() } })
  await page.setViewportSize({ width: 390, height: 844 })
  await next(page).click()
  await main(page).getByRole('dialog').getByRole('button', { name: 'Пропустить и идти дальше' }).click()
  await expect(new Table(page).sheet).toBeVisible()
  await page.getByRole('button', { name: 'На тропу' }).click()
  const skipped = main(page).locator('[data-step="set-tea-1"]').getByRole('button')
  await expect(skipped).toHaveAccessibleName('Снять и не попасться. Пропущено, можно вернуться')
  await skipped.click()
  await expect(main(page).getByRole('dialog').getByRole('button', { name: 'Решать' })).toBeVisible()
})

const lost = (l: number) => before('goro', ['skip-0.20'], { beat: { goro: { w: 0, l } } })
test('после одного поражения босса пропустить нельзя', async ({ open }) => {
  const page = await open({ state: lost(1) })
  await page.setViewportSize({ width: 1440, height: 900 })
  await expect(column(page).getByRole('button', { name: 'Сесть за доску' })).toBeVisible()
  await expect(column(page).getByRole('button', { name: 'Пропустить и идти дальше' })).toHaveCount(0)
})

test('после двух поражений босса пропускают, и ворота открываются', async ({ open }) => {
  const page = await open({ state: lost(2) })
  await page.setViewportSize({ width: 1440, height: 900 })
  await column(page).getByRole('button', { name: 'Пропустить и идти дальше' }).click()
  await expect(main(page).getByText('Ворота открыты. За подписью можно вернуться.')).toBeVisible()
  await expect(main(page).getByText('Ваш шаг в другом районе')).toBeVisible()
})

test('статья урока: кружочек у пройденного камня ведёт в учебник', async ({ open }) => {
  const page = await open({ state: before('0.05') })
  await expect(main(page).locator('[data-step="0.05"]').getByRole('button')).toHaveCount(1)
  await main(page).getByRole('button', { name: 'Учебник: Дыхания' }).click()
  await expect(page).toHaveURL(/#book\/manual\/breath/)
})
