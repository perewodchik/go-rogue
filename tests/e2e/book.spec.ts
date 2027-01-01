// Книга: полка, записки, учебник, доска с ходами.
import type { Page } from '@playwright/test'
import { ALL_NOTES, edge, EMPTY, numberOf, onLast, PICTURED, READER } from '../support/book.ts'
import { expect, test } from '../support/fixtures.ts'
import { finished, RESUME, stateWith } from '../support/matches.ts'
import { passSteps, savedIn, startStep } from '../support/start.ts'
import { Table } from '../support/table.ts'

const main = (page: Page) => page.getByRole('main')
const link = (page: Page, name: string | RegExp) => main(page).getByRole('link', { name })
const bar = (page: Page) => main(page).getByRole('group', { name: 'Ходы на доске' }).first()
/** Левая страница разворота, её номер в книге. */
const number = (page: Page) => main(page).locator('[data-number]').first()

test('К-1 полка: сколько собрано и прочитано', async ({ open }) => {
  const page = await open({ hash: 'book', state: READER })
  await expect(main(page).getByText('Собрано 7 записок')).toBeVisible()
  await expect(main(page).getByText('6 ещё не прочитаны')).toBeVisible()
  await expect(main(page).getByText('Прочитано 2 из 59 страниц')).toBeVisible()
  await link(page, 'Записки').click()
  await expect(page).toHaveURL(/#book\/notes$/)
})

test('К-2 чего нет в записках, видно по главам: у кого осталось и куда ещё не дошли', async ({ open }) => {
  const page = await open({ hash: 'book/notes', state: EMPTY })
  const tea = main(page).getByRole('region', { name: 'Чайная у станции' })
  await expect(tea.getByText('0 из 7 записок')).toBeVisible()
  await expect(tea.getByRole('button', { name: 'У Мики ещё 3' })).toBeVisible()
  const port = main(page).getByRole('listitem').filter({ hasText: 'Порт' })
  await expect(port).toContainText('Глава откроется, когда вы дойдёте до этого района.')
  // Записки ещё нет: вместо неё все записки.
  await page.goto(`${page.url().split('#')[0]}#book/notes/${numberOf(PICTURED.title)}`)
  await expect(main(page).getByRole('heading', { level: 1 })).toHaveText('Записки')
  await tea.getByRole('button', { name: 'У Горо ещё 3' }).click()
  await expect(page).toHaveURL(/#play/)
})

test('К-2 записки главы листаются по порядку, а из последней дорога ко всем', async ({ open }) => {
  const page = await open({ hash: 'book/notes', state: ALL_NOTES })
  await page.setViewportSize({ width: 1481, height: 866 })
  const cards = main(page).getByRole('region', { name: 'Чайная у станции' }).locator('[data-note]')
  await expect(cards.first()).toBeVisible()
  const count = await cards.count()
  expect(count).toBeGreaterThan(5)
  await cards.first().click()
  const title = main(page).getByRole('heading', { level: 1 })
  const near = main(page).getByRole('navigation', { name: 'Записки' }).getByRole('button')
  for (let i = 1; i < count; i++) {
    await expect(main(page).getByText(`${i} из ${count}`, { exact: true })).toBeVisible()
    const next = await near.last().innerText()
    await near.last().click()
    await expect(title).toHaveText(next)
  }
  await expect(main(page).getByText(`${count} из ${count}`, { exact: true })).toBeVisible()
  await expect(near).toHaveCount(1)
  await main(page).getByRole('button', { name: 'Все записки' }).click()
  await expect(page).toHaveURL(/#book\/notes$/)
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

test('К-4 страница учебника занимает разворот, из неё есть дорога к следующей', async ({ open }) => {
  const page = await open({ hash: 'book/manual/ladder', state: READER })
  await page.setViewportSize({ width: 1481, height: 866 })
  await expect(main(page).getByRole('article').getByRole('link', { name: 'Оглавление' })).toHaveCount(0)
  await onLast(page)
  await edge(page, 'onward').click()
  await expect(page).toHaveURL(/#book\/manual\/net$/)
  await link(page, 'Оглавление').click()
  await expect(page).toHaveURL(/#book\/manual\/c2$/)
})

test('К-6 доска: стрелки по бокам листают ходы, у края гаснут', async ({ open }) => {
  const page = await open({ hash: 'book/manual/ladder', state: READER })
  const [back, forward] = ['Ход назад', 'Ход вперёд'].map((name) => bar(page).getByRole('button', { name }))
  await expect(bar(page).getByText('3 хода')).toBeVisible()
  await expect(back!).toBeDisabled()
  const wood = (await bar(page).getByRole('img').boundingBox())!
  expect((await back!.boundingBox())!.x).toBeLessThan(wood.x)
  expect((await forward!.boundingBox())!.x).toBeGreaterThan(wood.x + wood.width - 1)
  for (const k of [1, 2, 3]) {
    await forward!.click()
    await expect(bar(page).getByText(`Ход ${k} из 3`)).toBeVisible()
  }
  await expect(forward!).toBeDisabled()
  await back!.click()
  await expect(bar(page).getByText('Ход 2 из 3')).toBeVisible()
  await expect(forward!).toBeEnabled()
})

test('К-6 номера ходов у записки выключаются насовсем', async ({ open }) => {
  const page = await open({ hash: `book/notes/${numberOf('Семь на семь')}`, state: ALL_NOTES })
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
  await expect(main(page).getByRole('button', { name: 'Дальше' })).toBeVisible()
  const first = await number(page).innerText()
  for (let i = 1; i <= 3; i++) {
    await page.keyboard.press('ArrowRight')
    await expect(bar(page).getByText(`Ход ${i} из 3`)).toBeVisible()
  }
  await expect(number(page)).toHaveText(first)
  for (let i = 0; i < 40 && (await number(page).innerText()) === first; i++)
    await page.keyboard.press('ArrowRight')
  await expect(number(page)).toHaveText(`${Number(first) + 2}`)
  await page.keyboard.press('ArrowLeft')
  await expect(number(page)).toHaveText(first)
  await expect(bar(page).getByText('Ход 3 из 3')).toBeVisible()
})

test('Замечание 43: ходы идут, только когда попросили, пауза их останавливает', async ({ open }) => {
  await test.step('движение включено', async () => {
    const page = await open({ hash: 'book', state: READER })
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await link(page, /^Закладка:/)
      .last()
      .click()
    // Раньше показ начинался сам через секунду.
    await page.waitForTimeout(1800)
    await expect(bar(page).getByText('3 хода')).toBeVisible()
    // Нажатие на доску показывает ходы подряд, второе останавливает.
    const wood = bar(page).getByRole('img')
    await wood.click()
    await expect(bar(page).getByText('Ход 1 из 3')).toBeVisible()
    await wood.click()
    const at = await bar(page).innerText()
    await page.waitForTimeout(1500)
    expect(await bar(page).innerText()).toBe(at)
    await wood.click()
    await expect(bar(page).getByText('Ход 3 из 3')).toBeVisible()
  })
})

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
  await table.pass()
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

test('У-7 с итога урока на страницу учебника', async ({ open }) => {
  const page = await startStep(open, '0.02')
  const table = new Table(page)
  await passSteps(table, '0.02', 0)
  await expect(table.sheet.getByText(/^Решено \d из \d$/)).toBeVisible()
  await table.button('Страница учебника').click()
  await expect(page).toHaveURL(/#book\/manual\/breath$/)
  await expect(main(page).getByRole('heading', { level: 1 })).toBeVisible()
})
