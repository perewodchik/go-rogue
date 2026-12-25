// Книга: полка, записки, учебник, доска с ходами.
import type { Page } from '@playwright/test'
import { ALL_NOTES, EMPTY, numberOf, PICTURED, READER } from '../support/book.ts'
import { passProblem } from '../support/drills.ts'
import { expect, test } from '../support/fixtures.ts'
import { finished, RESUME, stateWith } from '../support/matches.ts'
import { passSteps, savedIn, startStep } from '../support/start.ts'
import { Table } from '../support/table.ts'

const main = (page: Page) => page.getByRole('main')
const link = (page: Page, name: string | RegExp) => main(page).getByRole('link', { name })
const bar = (page: Page) => main(page).getByRole('group', { name: 'Ходы на доске' }).first()
const press = (page: Page, name: string) => bar(page).getByRole('button', { name, exact: true }).click()
/** Левая страница разворота, её номер в главе. */
const number = (page: Page) => main(page).locator('[data-number]').first()

test('К-1 полка: сколько собрано и прочитано', async ({ open }) => {
  const page = await open({ hash: 'book', state: READER })
  await expect(main(page).getByText('Собрано 8 записок')).toBeVisible()
  await expect(main(page).getByText('7 ещё не прочитаны')).toBeVisible()
  await expect(main(page).getByText('Прочитано 2 из 59 страниц')).toBeVisible()
  await link(page, 'Записки').click()
  await expect(page).toHaveURL(/#book\/notes$/)
})

test('К-2 чего нет в записках, видно по главам: у кого осталось и куда ещё не дошли', async ({ open }) => {
  const page = await open({ hash: 'book/notes/c1', state: EMPTY })
  await expect(main(page).getByText('0 из 8 записок')).toBeVisible()
  await expect(main(page).getByText('У Горо ещё 4')).toBeVisible()
  await expect(main(page).getByText('У Мики ещё 3')).toBeVisible()
  await link(page, 'Порт').click()
  await expect(page).toHaveURL(/#book\/notes\/c4$/)
  await expect(main(page).getByText('Глава откроется, когда вы дойдёте до этого района.')).toBeVisible()
  await page.goto(`${page.url().split('#')[0]}#book/notes/${numberOf(PICTURED.title)}`)
  await expect(
    main(page).getByText('Этой записки у вас ещё нет. Её отдаст соперник за победу.'),
  ).toBeVisible()
  await page.goto(`${page.url().split('#')[0]}#book/notes/c1`)
  await link(page, 'К соперникам').click()
  await expect(page).toHaveURL(/#play$/)
})

test('К-2 записки главы листаются по порядку, за последней начало главы', async ({ open }) => {
  const page = await open({ hash: 'book/notes/c1', state: ALL_NOTES })
  await page.setViewportSize({ width: 1481, height: 866 })
  const list = main(page).getByRole('listitem').getByRole('link')
  const count = await list.count()
  expect(count).toBe(8)
  await list.first().click()
  for (let i = 1; i < count; i++) {
    const before = await main(page).getByRole('heading', { level: 1 }).innerText()
    await main(page).locator('footer').getByRole('link').last().click()
    await expect(main(page).getByRole('heading', { level: 1 })).not.toHaveText(before)
  }
  await main(page).locator('footer').getByRole('link', { name: 'К началу главы' }).click()
  await expect(page).toHaveURL(/#book\/notes\/c1$/)
  await expect(main(page).getByText('8 из 8 записок')).toBeVisible()
})

test('К-3 источник записки спрятан, пока его не раскрыли', async ({ open }) => {
  const page = await open({ hash: `book/notes/${numberOf(PICTURED.title)}`, state: ALL_NOTES })
  await expect(main(page).getByRole('heading', { name: PICTURED.title })).toBeVisible()
  const source = link(page, PICTURED.page)
  await expect(source).toBeHidden()
  await main(page).getByText('Источник').click()
  await expect(source).toHaveAttribute('href', /^https:\/\/senseis\.xmp\.net\/\?/)
  expect((await savedIn(page))['read']).toHaveProperty([PICTURED.title])
})

test('К-4 оглавление: семь закладок, в них 59 страниц, отмечена та, где закладка', async ({ open }) => {
  const page = await open({ hash: 'book/manual', state: READER })
  const tabs = main(page).getByRole('navigation', { name: 'Части' }).getByRole('link')
  const pages = main(page).getByRole('listitem').getByRole('link')
  await expect(main(page).getByRole('heading', { level: 1, name: 'Учебник' })).toBeVisible()
  await expect(tabs).toHaveCount(7)
  await expect(pages.and(page.locator('[aria-current]'))).toHaveText(/^Лестница/)
  await expect(link(page, /^Читать дальше/)).toContainText('Лестница')
  let all = 0
  for (const tab of await tabs.all()) {
    await tab.click()
    await expect(tab).toHaveAttribute('aria-current', 'true')
    await expect(main(page).getByRole('heading', { level: 2, name: await tab.innerText() })).toBeVisible()
    all += await pages.count()
  }
  expect(all).toBe(59)
})

test('К-4 со страницы в оглавление той же части, на прежнее место прокрутки', async ({ open }) => {
  const page = await open({ hash: 'book/manual/c2', state: READER })
  await page.setViewportSize({ width: 390, height: 700 })
  const top = () => main(page).evaluate((main) => main.scrollTop)
  await link(page, /^Слабое место группы/).scrollIntoViewIfNeeded()
  await expect.poll(top).toBeGreaterThan(200)
  const was = await top()
  await link(page, /^Слабое место группы/).click()
  await expect(main(page).getByRole('heading', { level: 1, name: 'Слабое место группы' })).toBeVisible()
  await expect(main(page).getByText('Ближний бой 12 из 12')).toBeVisible()
  await link(page, 'Оглавление').click()
  await expect(page).toHaveURL(/#book\/manual\/c2$/)
  await expect(main(page).getByRole('heading', { level: 2, name: 'Ближний бой' })).toBeVisible()
  await expect.poll(top).toBe(was)
})

test('К-4 страница учебника занимает разворот, из неё есть дорога к следующей', async ({ open }) => {
  const page = await open({ hash: 'book/manual/ladder', state: READER })
  await page.setViewportSize({ width: 1481, height: 866 })
  await expect(main(page).getByRole('article').getByRole('link', { name: 'Оглавление' })).toHaveCount(0)
  await onLast(page)
  await link(page, /Следующая страница/).click()
  await expect(page).toHaveURL(/#book\/manual\/net$/)
  await link(page, 'Конец партии').click()
  await expect(page).toHaveURL(/#book\/manual\/c6$/)
})

test('К-6 доска: шаги, конец, начало и номера ходов', async ({ open }) => {
  const page = await open({ hash: 'book/manual/ladder', state: READER })
  await expect(bar(page).getByText('3 хода')).toBeVisible()
  await press(page, 'Ход вперёд')
  await expect(bar(page).getByText('Ход 1 из 3')).toBeVisible()
  await press(page, 'В конец')
  await expect(bar(page).getByText('Ход 3 из 3')).toBeVisible()
  await expect(bar(page).getByRole('button', { name: 'Повторить' })).toBeVisible()
  await press(page, 'Ход назад')
  await expect(bar(page).getByText('Ход 2 из 3')).toBeVisible()
  await press(page, 'В начало')
  await expect(bar(page).getByRole('button', { name: 'Ход назад' })).toBeDisabled()
  const numbers = bar(page).getByRole('button', { name: 'Номера ходов' })
  await expect(numbers).toHaveAttribute('aria-pressed', 'true')
  await numbers.click()
  await expect(numbers).toHaveAttribute('aria-pressed', 'false')
  expect((await savedIn(page))['book']).toMatchObject({ num: false })
  await page.reload()
  await expect(numbers).toHaveAttribute('aria-pressed', 'false')
})

test('К-6 стрелки листают ходы всех досок разворота, а за последним ходом страницы', async ({ open }) => {
  const page = await open({ hash: 'book/manual/ladder', state: READER })
  await expect(number(page)).toHaveText('1')
  await expect(main(page).getByRole('button', { name: 'Дальше' })).toBeVisible()
  for (let i = 1; i <= 3; i++) {
    await page.keyboard.press('ArrowRight')
    await expect(bar(page).getByText(`Ход ${i} из 3`)).toBeVisible()
  }
  await expect(number(page)).toHaveText('1')
  for (let i = 0; i < 40 && (await number(page).innerText()) === '1'; i++)
    await page.keyboard.press('ArrowRight')
  await expect(number(page)).toHaveText('3')
  await page.keyboard.press('ArrowLeft')
  await expect(number(page)).toHaveText('1')
  await expect(bar(page).getByText('Ход 3 из 3')).toBeVisible()
})

test('К-6 страница сама показывает ходы, пауза их останавливает', async ({ open }) => {
  await test.step('движение включено', async () => {
    const page = await open({ hash: 'book', state: READER })
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await link(page, /^Закладка:/)
      .last()
      .click()
    await press(page, 'Пауза')
    const at = await bar(page).innerText()
    await page.waitForTimeout(1500)
    expect(await bar(page).innerText()).toBe(at)
    await press(page, 'Показать')
    await expect(bar(page).getByText('Ход 3 из 3')).toBeVisible()
    await expect(bar(page).getByRole('button', { name: 'Повторить' })).toBeVisible()
  })
})

/** До конца главы: там «Попробовать», соседние главы и следующая. */
async function onLast(page: Page) {
  const next = main(page).getByRole('button', { name: 'Дальше' })
  await expect(next.or(link(page, /^Следующая страница/))).toBeVisible()
  while (await next.isVisible()) await next.click()
  await expect(link(page, /^Следующая страница/)).toBeVisible()
}

test('К-7 К-11 «Попробовать» ведёт за стол и обратно на ту же страницу', async ({ open }) => {
  const page = await open({ hash: 'book/manual/link', state: READER })
  await onLast(page)
  await main(page)
    .getByRole('button', { name: /^Урок «/ })
    .click()
  const table = new Table(page)
  await expect(table.board).toBeVisible()
  await page.getByRole('button', { name: 'На тропу', exact: true }).click()
  await expect(table.board).toBeHidden()
  await expect(page).toHaveURL(/#book\/manual\/link$/)
  await expect(main(page).getByRole('heading', { level: 1, name: 'Связано или разрезано' })).toBeVisible()
  await onLast(page)
  await main(page)
    .getByRole('button', { name: /^Задачи «/ })
    .click()
  await expect(table.board).toBeVisible()
})

test('К-7 закрытое задание говорит, где откроется', async ({ open }) => {
  const page = await open({ hash: 'book/manual/ladder', state: EMPTY })
  await onLast(page)
  await expect(main(page).getByText(/^откроется на тропе: Старый рынок, урок 1$/)).toBeVisible()
  await expect(
    main(page)
      .getByText(/^откроются после урока «/)
      .first(),
  ).toBeVisible()
  await expect(main(page).getByRole('button', { name: /^Урок «/ })).toHaveCount(0)
})

test('К-8 закладка: полка предлагает последнюю книгу и страницу', async ({ open }) => {
  const page = await open({ hash: 'book/manual/net', state: EMPTY })
  const name = await main(page).getByRole('heading', { level: 1 }).innerText()
  await link(page, 'Оглавление').click()
  await link(page, 'Полка').click()
  await link(page, `Закладка: «${name}»`).click()
  await expect(page).toHaveURL(/#book\/manual\/net$/)
})

test('К-9 страница прочитана, когда дошли до последнего шага', async ({ open }) => {
  const page = await open({ hash: 'book/manual/net', state: EMPTY })
  const name = await main(page).getByRole('heading', { level: 1 }).innerText()
  expect((await savedIn(page))['read']).toEqual({})
  await onLast(page)
  expect((await savedIn(page))['read']).toEqual({ 'manual/net': 1 })
  await link(page, 'Оглавление').click()
  await expect(link(page, new RegExp(`^${name}.*Прочитано`))).toBeVisible()
})

test('К-10 памятка: нажатие на рисунок показывает ходы', async ({ open }) => {
  const page = await open({ hash: 'book/manual/r-before', state: READER })
  await onLast(page)
  await main(page).getByRole('img', { name: 'Ответ соперника' }).click()
  await expect(main(page).getByText('Ход 2 из 2')).toBeVisible()
})

test('П-8 с итога партии записка открывается в книге', async ({ open }) => {
  const page = await open({ state: { ...stateWith(finished(true)), notes: [] }, hurry: 8 })
  await page.getByRole('button', { name: RESUME }).first().dispatchEvent('click')
  const table = new Table(page)
  await table.button('Пас').click()
  await table.button('Всё верно').click()
  await table.sheet
    .getByText(/Записка|записк/)
    .first()
    .waitFor()
  await table.button(/апис/).click()
  await expect(page).toHaveURL(/#book\/notes\/\d+$/)
  const title = notes(await savedIn(page))[0]!
  await expect(main(page).getByRole('heading', { name: title })).toBeVisible()
})
const notes = (saved: Record<string, unknown>) => saved['notes'] as string[]

test('У-7 с итога урока к задачам темы, оттуда на страницу учебника', async ({ open }) => {
  // Ветку урока уже пропустили, иначе сначала предложат её.
  const page = await startStep(open, '0.02', 8, ['skip-0.02'])
  const table = new Table(page)
  await passSteps(table, '0.02', 0)
  await expect(table.sheet.getByText('Всё с первого раза.')).toBeVisible()
  await expect(table.sheet.getByRole('img', { name: /^Ступень \d из/ })).toBeVisible()
  await table.button('Задачи по теме').click()
  await passProblem(table, '0.02', 0)
  await passProblem(table, '0.02', 1)
  await table.button('Страница учебника').click()
  await expect(page).toHaveURL(/#book\/manual\/atari$/)
  await expect(main(page).getByRole('heading', { level: 1 })).toBeVisible()
})
