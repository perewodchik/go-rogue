// Окно разбора: открывается у любой доски, помнит ветки, на компьютере летает, на телефоне это шторка.
import type { Page } from '@playwright/test'
import { READER } from '../support/book.ts'
import { keepFonts, prepare } from '../support/browser.ts'
import { FakeOgs, LOGGED } from '../support/fake-ogs.ts'
import { expect, test } from '../support/fixtures.ts'
import { OPEN, RESUME, stateWith } from '../support/matches.ts'
import { progressAt, ROUTE } from '../support/states.ts'
import { solveProblem } from '../support/drills.ts'
import { Table } from '../support/table.ts'

const COURSE = 'drills/course/growth'
const study = (page: Page) => page.getByRole('dialog', { name: 'Разбор', exact: true })
const key = (page: Page, name: string | RegExp) => study(page).getByRole('button', { name, exact: true })
const start = (page: Page) => page.getByRole('button', { name: 'Разобрать на доске' }).first()
const board = (page: Page) => study(page).getByRole('application')
/** Ходы на карте вместе с начальной позицией. */
const moves = (page: Page) => study(page).getByRole('group', { name: 'Ходы и ветки' }).getByRole('button')
/** Раздел под ходами. Окно помнит последний. */
const part = (page: Page, name: 'Оценка' | 'Ветки' | 'Доска') =>
  study(page).getByRole('tab', { name }).click()
const boxOf = async (page: Page) => (await study(page).boundingBox())!

/** Нажимает на доску разбора: доля ширины и высоты дерева от середины. */
async function put(page: Page, right: number, down: number): Promise<void> {
  const box = (await board(page).boundingBox())!
  const side = Math.min(box.width, box.height)
  await page.mouse.click(box.x + box.width / 2 + right * side, box.y + box.height / 2 + down * side)
}
async function drag(page: Page, from: [number, number], by: [number, number]): Promise<void> {
  await page.mouse.move(...from)
  await page.mouse.down()
  await page.mouse.move(from[0] + by[0] / 2, from[1] + by[1] / 2)
  await page.mouse.move(from[0] + by[0], from[1] + by[1])
  await page.mouse.up()
}

test('РД-2 РД-7 ветки: растут, листаются стрелками, стираются и ждут до следующего раза', async ({
  open,
}) => {
  const page = await open({ hash: COURSE })
  await start(page).click()
  await part(page, 'Ветки')
  await expect(moves(page)).toHaveCount(5)
  await expect(study(page).getByText('Ход чёрных')).toBeVisible()
  await put(page, 0, 0)
  await expect(study(page).getByText('Ход белых')).toBeVisible()
  await put(page, 0, 0)
  await expect(study(page).getByText('Здесь уже стоит камень.')).toBeVisible()
  await put(page, 0.1, 0.2)
  await expect(moves(page)).toHaveCount(7)

  await page.keyboard.press('ArrowLeft')
  await put(page, -0.1, 0.2)
  await expect(moves(page)).toHaveCount(8)
  await page.keyboard.press('ArrowUp')
  await expect(moves(page).and(page.locator('[aria-current]'))).toHaveCount(1)
  await page.keyboard.press('Home')
  await expect(study(page).getByText('Начало', { exact: true }).first()).toBeVisible()
  // Ход самой партии стереть нельзя.
  await moves(page).nth(1).click()
  await expect(key(page, 'Стереть ход и всё после него')).toBeDisabled()

  await page.keyboard.press('Escape')
  await expect(study(page)).toHaveCount(0)
  await page.reload()
  await start(page).click()
  await expect(moves(page)).toHaveCount(8)
  await moves(page).last().click()
  await key(page, 'Стереть ход и всё после него').click()
  await expect(moves(page)).toHaveCount(7)
  // Два хода человека подряд: сначала пропал последний, теперь вся ветка.
  await key(page, 'Стереть ход и всё после него').click()
  await expect(moves(page)).toHaveCount(5)
  await study(page).getByRole('button', { name: 'Вернуть ветку' }).click()
  await expect(moves(page)).toHaveCount(7)
  // Кнопка пропала, а стрелки по-прежнему листают.
  await page.keyboard.press('Home')
  await expect(study(page).getByText('Начало', { exact: true }).first()).toBeVisible()
})

test('РД-7 заметка: стрелки в ней двигают курсор, а сама она ждёт до следующего раза', async ({ open }) => {
  const page = await open({ hash: COURSE })
  await start(page).click()
  await part(page, 'Ветки')
  const note = study(page).getByRole('textbox', { name: 'Заметка к ходу' })
  await page.keyboard.press('Home')
  await note.fill('Белых тут мало')
  await note.press('ArrowLeft')
  await expect(study(page).getByText('Начало', { exact: true }).first()).toBeVisible()
  await key(page, 'Закрыть').click()
  await start(page).click()
  await page.keyboard.press('Home')
  await expect(note).toHaveValue('Белых тут мало')
})

test('РД-4 территория, счёт и лучшие ходы', async ({ open }) => {
  const page = await open({ hash: COURSE })
  await start(page).click()
  await key(page, 'Территория').click()
  await expect(study(page).getByText(/впереди на ≈|Почти поровну/)).toBeVisible({ timeout: 15_000 })
  await expect(study(page).getByRole('img', { name: /Шанс чёрных \d+%/ })).toBeVisible()
  await key(page, 'Лучшие ходы').click()
  await expect(key(page, 'Лучшие ходы')).toHaveAttribute('aria-pressed', 'true')

  await key(page, 'Посчитать все ходы').click()
  const graph = study(page).getByRole('slider', { name: 'График счёта' })
  const box = (await graph.boundingBox())!
  await page.mouse.click(box.x + box.width - 10, box.y + 20)
  await expect(graph).toHaveAttribute('aria-valuenow', '4')
  await page.mouse.click(box.x + 9, box.y + 20)
  await expect(study(page).getByText('Начало', { exact: true }).first()).toBeVisible()
  await key(page, 'Ход компьютера').click()
  await expect(study(page).getByText('Ход белых')).toBeVisible({ timeout: 15_000 })
})

/** Взять за шапку и отпустить указатель в этой точке экрана. */
async function carry(page: Page, to: [number, number]): Promise<void> {
  const { x, y } = await boxOf(page)
  await drag(page, [x + 60, y + 24], [to[0] - x - 60, to[1] - y - 24])
}
/** Окно доехало и стоит. */
const stands = (page: Page, box: Partial<Awaited<ReturnType<typeof boxOf>>>) =>
  expect.poll(() => boxOf(page)).toMatchObject(box)

test('РД-8 окно: прилипает к полям, растёт вместе с доской, место помнится', async ({ open }) => {
  const page = await open({ hash: COURSE })
  await page.setViewportSize({ width: 1366, height: 900 })
  await start(page).click()
  await stands(page, { x: 946, y: 135, width: 404, height: 749 })
  // Нажатие с дрогнувшей рукой окно не сдвигает.
  await drag(page, [1006, 159], [-3, 2])
  await stands(page, { x: 946, y: 135 })
  await drag(page, [1006, 159], [-400, -50])
  await stands(page, { x: 546, y: 85, width: 404 })
  await drag(page, [546, 400], [-40, 0])
  const sized = await boxOf(page)
  expect([sized.x, sized.width]).toEqual([506, 444])
  const wood = (await board(page).boundingBox())!
  expect(wood.width).toBe(sized.width - 24)
  await carry(page, [90, 300])
  await stands(page, { x: 16, width: 444 })

  await key(page, 'Закрыть').click()
  await expect(study(page)).toHaveCount(0)
  await start(page).click()
  await stands(page, { x: 16, width: 444 })
  // Ушли на другую страницу: доски, которую разбирали, больше нет.
  await page.evaluate(() => void (location.hash = 'book'))
  await expect(study(page)).toHaveCount(0)
})

test('РД-8 окно: колонка у края, крупный вид и полоска внизу', async ({ open }) => {
  const page = await open({ hash: COURSE })
  await page.setViewportSize({ width: 1366, height: 900 })
  await start(page).click()
  await carry(page, [1365, 400])
  await stands(page, { x: 954, y: 8, width: 404, height: 884 })
  await key(page, 'Открепить от края').click()
  await stands(page, { width: 404, height: 749 })
  await carry(page, [600, 1])
  await stands(page, { y: 16, height: 868 })
  await key(page, 'Сделать меньше').click()
  await stands(page, { height: 749 })

  await carry(page, [600, 899])
  await stands(page, { y: 844, width: 300, height: 48 })
  await expect(board(page)).toHaveCount(0)
  await study(page).getByRole('heading').click()
  await stands(page, { height: 749 })
  // Передумали на полпути: Escape возвращает окно, а не закрывает его.
  const { x, y } = await boxOf(page)
  await page.mouse.move(x + 60, y + 24)
  await page.mouse.down()
  await page.mouse.move(300, 300, { steps: 3 })
  await page.keyboard.press('Escape')
  await page.mouse.up()
  await stands(page, { x, y })
})

test('РД-8 телефон: шторка по содержимому, её смахивают вниз и закрывают нажатием мимо', async ({ open }) => {
  const page = await open({ hash: COURSE })
  await page.setViewportSize({ width: 390, height: 844 })
  await start(page).click()
  await stands(page, { x: 0, width: 390, y: 101, height: 743 })
  const before = await boxOf(page)
  // Чуть опустили и придержали: шторка возвращается. Резкое движение её закрыло бы.
  await page.mouse.move(150, before.y + 20)
  await page.mouse.down()
  await page.mouse.move(150, before.y + 80, { steps: 3 })
  await stands(page, { y: before.y + 60 })
  await page.waitForTimeout(150)
  await page.mouse.up()
  await stands(page, { y: before.y })
  await drag(page, [150, before.y + 20], [0, 400])
  await expect(study(page)).toHaveCount(0)
  await start(page).click()
  await stands(page, { y: before.y })
  await page.mouse.click(200, 20)
  await expect(study(page)).toHaveCount(0)
})

test('РД-5 РД-7 партия на тропе: ветки можно, подсказок нет, новый ход виден и в разборе', async ({
  open,
  page,
}) => {
  await open({ state: stateWith(OPEN.nao1), hurry: 8 })
  await page.getByRole('button', { name: RESUME }).first().dispatchEvent('click')
  const table = new Table(page)
  await expect(table.button('Пас')).toBeEnabled({ timeout: 8000 })
  await start(page).click()
  await expect(key(page, 'Лучшие ходы')).toBeDisabled()
  await key(page, 'Территория').click()
  await expect(study(page).getByText(/^Окружено: чёрные \d+, белые \d+$/)).toBeVisible()
  await part(page, 'Ветки')
  await expect(moves(page)).toHaveCount(9)
  await put(page, 0, 0.4)
  await expect(moves(page)).toHaveCount(10)
  // Ветка в окне партию не трогает, а ход в партии приходит в окно.
  await page.getByRole('application', { name: /^Доска/ }).focus()
  await table.tap('ba')
  await expect(moves(page)).toHaveCount(12, { timeout: 15_000 })
})

test('РД-1 книга: открывается показанный ход, стрелки листают разбор, а не книгу', async ({ open }) => {
  const page = await open({ hash: 'book/manual/nine', state: READER })
  await page.getByRole('main').getByRole('button', { name: 'Ход вперёд' }).first().click()
  await start(page).click()
  await expect(study(page).getByText('1 E5')).toBeVisible()
  const address = page.url()
  for (const name of ['ArrowRight', 'ArrowRight', 'ArrowLeft']) await page.keyboard.press(name)
  await expect(study(page).getByText('Начало', { exact: true }).first()).toBeVisible()
  expect(page.url()).toBe(address)
})

test('РД-5 задача: лучшие ходы закрыты до ответа', async ({ open }) => {
  const done = { 'st-arrive': 1, '0.01': 1, '0.02': 1 }
  const state = { ...progressAt(ROUTE.indexOf('0.02') + 1, 1), done }
  const page = await open({ hash: 'drills', state, chance: 0.37, hurry: 8 })
  const analyse = page.getByRole('button', { name: 'Разбор', exact: true })
  await page.getByRole('button', { name: 'Решать задачи' }).click()
  await analyse.click()
  await expect(study(page).getByText('Лучшие ходы откроются после вашего ответа.')).toBeVisible()
  await expect(key(page, 'Лучшие ходы')).toBeDisabled()
  await page.keyboard.press('Escape')
  const table = new Table(page)
  await solveProblem(table, '0.02', 0)
  await expect(table.button('Дальше')).toBeVisible()
  await analyse.click()
  await expect(key(page, 'Лучшие ходы')).toBeEnabled()
})

test('РД-6 OGS: анализ в партии выключен, а свои ветки открыты, подсказок нет', async ({ page, site }) => {
  const ogs = new FakeOgs()
  ogs.games.get(700)!.data['disable_analysis'] = true
  await keepFonts(page.context())
  await ogs.attach(page.context())
  await prepare(page, { lang: 'ru' })
  await page.addInitScript((kept) => localStorage.setItem('tropa.ogs', kept), JSON.stringify(LOGGED))
  await page.goto(`${site}#play/live`)
  await page.getByRole('button', { name: /Boris.*Ваш ход/ }).click()
  await start(page).click()
  await expect(key(page, 'Лучшие ходы')).toBeDisabled()
  // Ходов ещё нет, на карте одно начало.
  await part(page, 'Ветки')
  await expect(moves(page)).toHaveCount(1)
  await put(page, 0, 0.3)
  await expect(moves(page)).toHaveCount(2)
})
