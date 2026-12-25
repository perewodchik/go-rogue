import { readFileSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'
import type { Page } from '@playwright/test'
import { target } from '../support/app.ts'
import { closeOgs, keepFonts, prepare } from '../support/browser.ts'
import { answerNote, FeedbackForm, writtenNotes } from '../support/feedback.ts'
import { expect, test } from '../support/fixtures.ts'
import { type OwnServer, portFor, startServer } from '../support/server.ts'
import { stepStone } from '../support/start.ts'
import { progressAt, ROUTE } from '../support/states.ts'
import { Table } from '../support/table.ts'

let server: OwnServer
test.beforeEach(async ({}, info) => {
  server = await startServer(portFor(info))
})
test.afterEach(() => server.stop())

/** Запоминает страницу, из которой браузер рисует снимок. */
const spyOnShot = (page: Page) =>
  page.addInitScript(() => {
    const own = XMLSerializer.prototype.serializeToString
    XMLSerializer.prototype.serializeToString = function (root) {
      const text = own.call(this, root)
      Object.assign(window, { shotText: text })
      return text
    }
  })
/** Прототип записывал место со знаком «#». */
const at = (path: string) => (target === 'new' ? '/' : '#') + path

async function enter(page: Page, hash = '', name = 'Аграфена'): Promise<FeedbackForm> {
  await keepFonts(page.context())
  await closeOgs(page.context())
  const state = progressAt(24, 7) as { hero: object }
  await prepare(page, { lang: 'ru', state: { ...state, hero: { ...state.hero, name } } })
  await spyOnShot(page)
  await page.goto(`${server.url}#${hash}`)
  await page.getByRole('main').waitFor()
  return new FeedbackForm(page)
}

test('Ф-1 Ф-3 Ф-5 Ф-7 F2, снимок, пометки, отправка и ответ', async ({ page }) => {
  const feedback = await enter(page, 'me/studio')
  await page.keyboard.press('F2')
  await expect(feedback.text).toBeFocused()
  await page.keyboard.press('Control+Enter')
  await expect(feedback.form).toBeVisible()
  await page.keyboard.type('Доска слишком светлая')
  await feedback.shoot()
  await expect(feedback.text).toBeFocused()
  await feedback.circle(0.4, 0.5)
  await expect(feedback.form.getByText('1 метка')).toBeVisible()
  await feedback.picture.click({ position: { x: 20, y: 20 }, force: true })
  await expect(feedback.form.getByText('2 метки')).toBeVisible()
  await feedback.button('Убрать метку').click()
  await expect(feedback.form.getByText('1 метка')).toBeVisible()
  await page.keyboard.press('Control+Enter')
  await expect(page.getByRole('status').getByText('Записано, №1')).toBeVisible()
  await expect(feedback.form).toBeHidden()

  const [note] = writtenNotes(server.data)
  expect(note).toMatchObject({ no: 1, text: 'Доска слишком светлая', page: at('me/studio'), done: null })
  expect(note!.ctx).toMatchObject({
    tab: 'me',
    args: ['studio'],
    lang: 'ru',
    theme: expect.any(String),
    server: true,
  })
  expect(note!.ctx.marks).toHaveLength(1)
  expect(note!.ctx.marks![0]!.on).toContain(' > ')
  const { width, height } = page.viewportSize()!
  expect(note!.ctx.size).toEqual([width, height])
  expect(existsSync(resolve(server.data, 'feedback', note!.shot!))).toBe(true)

  answerNote(server.data, 1, 'Сделали темнее')
  await page.getByRole('button', { name: /Ещё одно/ }).click()
  await feedback.form.getByRole('radio', { name: 'Мои замечания' }).click()
  await expect(feedback.form.getByText('№1')).toBeVisible()
  await expect(feedback.form.getByText('сделано')).toBeVisible()
  await expect(feedback.form.getByText('Сделали темнее')).toBeVisible()
  await expect(feedback.form.getByText('Мастерская')).toBeVisible()
  await feedback.button('Снимок к замечанию 1').click()
  await expect(page.getByRole('dialog', { name: 'Снимок страницы' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog', { name: 'Снимок страницы' })).toBeHidden()
  await expect(feedback.form).toBeVisible()
  await feedback.button('Закрыть').click()
  await expect(feedback.form).toBeHidden()
})

test('Ф-2 черновик переживает другой раздел и перезагрузку', async ({ page }) => {
  const feedback = await enter(page, 'trail')
  await feedback.opener.click()
  await page.keyboard.type('Первая мысль')
  await feedback.shoot()
  await feedback.circle(0.5, 0.5)
  await page.getByRole('button', { name: 'Книга' }).click()
  await expect(page).toHaveURL(/[#/]book$/)
  await expect(feedback.text).toHaveValue('Первая мысль')
  await page.waitForTimeout(600)
  await page.reload()
  await page.getByRole('main').waitFor()
  await expect(feedback.form).toBeHidden()
  await feedback.opener.click()
  await expect(feedback.text).toHaveValue('Первая мысль')
  await expect(feedback.picture).toBeVisible()
  await expect(feedback.form.getByText('1 метка')).toBeVisible()
  await feedback.button('Убрать').last().click()
  await expect(feedback.picture).toBeHidden()
})

test('Ф-3 крупный снимок: пометка, ловушка фокуса, Escape', async ({ page }) => {
  const feedback = await enter(page, 'book')
  await page.keyboard.press('F2')
  await feedback.shoot()
  await feedback.button('Крупнее').click()
  const big = page.getByRole('dialog', { name: 'Снимок страницы' })
  await expect(big.getByRole('button', { name: 'Готово' })).toBeFocused()
  await feedback.circle(0.5, 0.4, 0.1, big.getByRole('img'))
  await expect(big.getByRole('button', { name: 'Убрать метку' })).toBeVisible()
  await big.getByRole('button', { name: 'Готово' }).focus()
  await page.keyboard.press('Tab')
  await expect(big.getByRole('button', { name: 'Убрать метку' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(big).toBeHidden()
  await expect(feedback.form.getByText('1 метка')).toBeVisible()
})

test('Ф-4 имя, логин и пароль на снимок не попадают', async ({ page }) => {
  const feedback = await enter(page, 'me/login')
  await page.getByLabel('Логин').fill('agrafena77')
  await page.locator('input[type=password]').first().fill('test-Secret-1')
  await page.keyboard.press('F2')
  await page.keyboard.type('Имя')
  await feedback.shoot()
  const text = await page.evaluate(() => (window as unknown as { shotText: string }).shotText)
  expect(text).toContain('••••••••')
  for (const secret of ['Аграфена', 'agrafena77', 'test-Secret-1', 'Снять страницу'])
    expect(text, secret).not.toContain(secret)
})

test('Ф-5 за столом: занятие, шаг и позиция. Escape закрывает форму, а не стол', async ({ page }) => {
  const feedback = await enter(page)
  await stepStone(page, ROUTE[24]!).click()
  await page.getByRole('dialog').first().getByRole('button').first().click()
  const table = new Table(page)
  await expect(table.sheet).toBeVisible()
  await page.keyboard.press('F2')
  await page.keyboard.type('На доске')
  await feedback.shoot()
  await page.keyboard.press('Escape')
  await expect(feedback.form).toBeHidden()
  await expect(table.sheet).toBeVisible()
  await expect(feedback.opener).toBeVisible()
  await page.keyboard.press('F2')
  await feedback.button(/Отправить/).click()
  await expect(page.getByText('Записано, №1')).toBeVisible()
  const { page: where, ctx } = writtenNotes(server.data)[0]!
  expect(where).toContain(' · ')
  expect(ctx.table).toMatchObject({ id: '0.20', step: '1/1', board: 9, turn: 'B' })
})

test('Ф-6 сервер не принял: замечание ждёт и уходит, когда связь вернулась', async ({ page }) => {
  const feedback = await enter(page)
  await page.route('**/api/feedback', (route) => route.abort())
  await page.keyboard.press('F2')
  await page.keyboard.type('Без связи')
  await page.keyboard.press('Control+Enter')
  await expect(page.getByText('Записано. Отправим чуть позже.')).toBeVisible()
  await page.keyboard.press('F2')
  await feedback.form.getByRole('radio', { name: 'Мои замечания' }).click()
  await expect(feedback.form.getByText('не отправлено')).toBeVisible()
  await expect(feedback.form.getByText('Сервер не отвечает. Показаны только неотправленные.')).toBeVisible()
  await page.unroute('**/api/feedback')
  await page.evaluate(() => dispatchEvent(new Event('online')))
  await expect.poll(() => writtenNotes(server.data).length).toBe(1)
})

test('Ф-6 без сервера всё скачивается одним файлом', async ({ open }) => {
  const page = await open({ hash: 'book' })
  const feedback = new FeedbackForm(page)
  await page.keyboard.press('F2')
  await page.keyboard.type('Из файла <b>')
  await feedback.shoot()
  await page.keyboard.press('Control+Enter')
  await expect(page.getByText('Записано, №1')).toBeVisible()
  await page.keyboard.press('F2')
  await feedback.form.getByRole('radio', { name: 'Мои замечания' }).click()
  await expect(
    feedback.form.getByText('Замечания лежат в этом браузере. Скачайте файл и передайте разработчику.'),
  ).toBeVisible()
  // В прототипе кнопка ничего не скачивает: ссылка создана в чужом документе. FINDINGS, 42.
  test.skip(target === 'old', 'в прототипе файл не скачивается')
  const download = page.waitForEvent('download')
  await feedback.button('Скачать все').click()
  const file = await download
  expect(file.suggestedFilename()).toMatch(/^tropa-zamechaniya-[\d-]+\.html$/)
  const html = readFileSync(await file.path(), 'utf8')
  const json = html.match(/id="tropa-feedback">(.*)<\/script>/)![1]!
  expect(JSON.parse(json)).toMatchObject([{ no: 1, text: 'Из файла <b>', page: at('book'), shot: '#shot-1' }])
  expect(html).toContain('<img id="shot-1" src="data:image/jpeg')
  expect(html).toContain('Из файла &lt;b&gt;')
})

test('кнопка на компьютере есть везде и не лежит на листе партии', async ({ page }) => {
  test.skip(target === 'old', 'в прототипе кнопка в другом месте')
  const feedback = await enter(page)
  for (const size of [
    { width: 1920, height: 911 },
    { width: 1024, height: 768 },
  ]) {
    await page.setViewportSize(size)
    for (const hash of ['trail', 'book', 'book/manual/side', 'drills', 'play', 'me', 'dev']) {
      await page.goto(`${server.url}#${hash}`)
      await expect(feedback.opener, hash).toBeInViewport({ ratio: 1 })
    }
  }
  await page.goto(`${server.url}#play`)
  await page.getByRole('main').getByRole('button', { name: 'Сесть за доску' }).click()
  const table = new Table(page)
  await expect(table.button('Пас')).toBeVisible()
  const [key, sheet] = [(await feedback.opener.boundingBox())!, (await table.sheet.boundingBox())!]
  expect(key.x + key.width).toBeLessThan(sheet.x)
  const look = (await page.getByRole('button', { name: 'Вид' }).boundingBox())!
  expect(key.y + key.height, 'не лежит на «Виде»').toBeLessThan(look.y)
  await feedback.opener.click()
  await expect(feedback.form).toBeVisible()
})

test.describe('телефон', () => {
  test.use({ viewport: { width: 402, height: 690 }, hasTouch: true, isMobile: true })

  test('форму открывает встряска, iPhone один раз просит разрешить', async ({ page }) => {
    test.skip(target === 'old', 'в прототипе встряски нет')
    await page.addInitScript(() => {
      const asked = Object.assign(window, { asked: 0 })
      Object.assign(DeviceMotionEvent, {
        requestPermission: () => (asked.asked++, Promise.resolve('granted')),
      })
    })
    const feedback = await enter(page, 'drills')
    await expect(feedback.opener).toHaveCount(0)
    const shake = () =>
      page.evaluate(async () => {
        for (const x of [20, -20, 20, -20]) {
          dispatchEvent(new DeviceMotionEvent('devicemotion', { acceleration: { x, y: 0, z: 0 } }))
          await new Promise((done) => setTimeout(done, 60))
        }
      })
    await shake()
    await expect(feedback.form).toBeVisible()
    await feedback.button('Открывать, когда потрясу телефон').click()
    await expect(feedback.button('Открывать, когда потрясу телефон')).toHaveCount(0)
    await feedback.button('Закрыть').click()
    // Открыли заново: разрешение возобновляет первое же нажатие, и вопроса в форме больше нет.
    await page.reload()
    await page.getByRole('button', { name: 'Книга' }).click()
    expect(await page.evaluate(() => (window as unknown as { asked: number }).asked)).toBe(1)
    await shake()
    await expect(feedback.form).toBeVisible()
    await expect(feedback.button('Открывать, когда потрясу телефон')).toHaveCount(0)
  })
})
