// Телефон. Урок и задачи: доска сверху, лист под ней. OGS и Fox: доска внизу, лист над ней, кнопки под ней.
import { mkdirSync } from 'node:fs'
import { target } from '../support/app.ts'
import { FakeFox, FOX_LOGIN } from '../support/fake-fox.ts'
import { FakeOgs, LOGGED } from '../support/fake-ogs.ts'
import { expect, test } from '../support/fixtures.ts'
import { visitor } from '../support/friend.ts'
import { HALLS } from '../../apps/server/src/fox/names.ts'
import { keepFonts, prepare } from '../support/browser.ts'
import { mixState } from '../support/drills.ts'
import { lessonOf } from '../support/lessons.ts'
import { boxOf, expectHighBoard, expectLowBoard } from '../support/phone.ts'
import { portFor, startServer } from '../support/server.ts'
import { startStep } from '../support/start.ts'
import { passStep, Table } from '../support/table.ts'

test.skip(target === 'old', 'в прототипе лист под доской')

/** TROPA_SNAP=1: оставить снимки, чтобы посмотреть глазами. */
async function snap({ page }: Table, name: string): Promise<void> {
  if (!process.env['TROPA_SNAP']) return
  mkdirSync('.work/snap', { recursive: true })
  await page.screenshot({ path: `.work/snap/t-${name}-${page.viewportSize()!.width}.png` })
}
const PHONES = [
  { width: 402, height: 690, board: 220 },
  { width: 390, height: 844, board: 280 },
  { width: 375, height: 560, board: 220 },
]
for (const { board: least, ...size } of PHONES)
  for (const id of ['0.01', '0.06', '0.08', '1.03'])
    test(`урок ${id}, ${size.width}×${size.height}`, async ({ open, page }) => {
      test.setTimeout(60_000)
      await page.setViewportSize(size)
      await startStep(open, id)
      const table = new Table(page)
      const { steps, views } = lessonOf(id)
      for (const [i, step] of steps.entries()) {
        await expect(
          table.sheet.getByRole('group', { name: `Шаг ${i + 1} из ${steps.length}` }),
        ).toBeVisible()
        await expectHighBoard(table, least)
        await snap(table, `${id}-${i + 1}`)
        await passStep(table, step, views[i]!)
      }
      await expect(table.sheet.getByRole('heading', { name: 'Урок пройден' })).toBeVisible()
      await expectHighBoard(table, least)
      await snap(table, `${id}-end`)
    })

test('смесь: вопрос с вариантами', async ({ open, page }) => {
  await page.setViewportSize({ width: 402, height: 690 })
  await open({ hash: 'drills', state: mixState(), hurry: 8 })
  await page
    .getByRole('button', { name: /Продолжить/ })
    .first()
    .click()
  const table = new Table(page)
  await expectHighBoard(table, 220)
  await snap(table, 'mix')
})

test('OGS', async ({ page, site }) => {
  await page.setViewportSize({ width: 402, height: 690 })
  const ogs = new FakeOgs()
  await keepFonts(page.context())
  await ogs.attach(page.context())
  await prepare(page, { lang: 'ru' })
  await page.addInitScript((kept) => localStorage.setItem('tropa.ogs', kept), JSON.stringify(LOGGED))
  await page.goto(`${site}#play/live`)
  await page.getByRole('button', { name: 'Найти соперника' }).click()
  await expect(page.getByText('Ищем соперника')).toBeVisible()
  ogs.startMatch()
  const table = new Table(page)
  await expect(table.sheet.getByText('Ваш ход.')).toBeVisible()
  const board = await expectLowBoard(table, 280)
  await snap(table, 'ogs')
  for (const name of ['Пас', 'Вернуть ход', 'Сдаться'])
    if (await table.button(name).count())
      expect((await boxOf(table.button(name))).y).toBeGreaterThanOrEqual(board.y + board.height)
  await table.tap('ee')
  await expect(table.sheet.getByText('Ходит Boris.')).toBeVisible()
  expect(await expectLowBoard(table, 280), 'доска не прыгает от хода').toEqual(board)
})

test('Fox', async ({ browser }, info) => {
  const fox = await FakeFox.open()
  const server = await startServer(portFor(info), { env: { TROPA_FOX: fox.address } })
  try {
    const page = await visitor(browser, `${server.url}#play/fox`)
    await page.setViewportSize({ width: 402, height: 690 })
    await page.getByLabel('Логин Fox').fill(FOX_LOGIN.name)
    await page.getByRole('textbox', { name: 'Пароль Fox' }).fill(FOX_LOGIN.password)
    await page.getByRole('button', { name: 'Войти в Fox' }).click()
    await page.getByRole('button', { name: 'Найти соперника' }).click()
    await expect.poll(() => fox.last(HALLS.search)).toBeTruthy()
    fox.startMatch()
    const table = new Table(page)
    await expect(table.sheet.getByText('Ваш ход.')).toBeVisible()
    const board = await expectLowBoard(table, 280)
    await snap(table, 'fox')
    await table.button('Сдаться').click()
    expect(await expectLowBoard(table, 280)).toEqual(board)
  } finally {
    await server.stop()
    await fox.close()
  }
})

test('задание прилипло к низу листа, вокруг него бумага', async ({ open, page }) => {
  await page.setViewportSize({ width: 375, height: 560 })
  await startStep(open, '0.01')
  const table = new Table(page)
  const act = table.sheet.getByText('Поставьте чёрный камень')
  await expect(act).toBeVisible()
  await expect.poll(() => table.sheet.evaluate((el) => el.scrollHeight - el.clientHeight)).toBeGreaterThan(20)
  await snap(table, 'act')
  // Что нарисовано на 5 пикселей выше строки: бумага самой строки, а не текст под ней.
  const isPaper = await act.evaluate((el) => {
    const { left, top, width } = el.getBoundingClientRect()
    return [2, width / 2, width - 2].every((x) => document.elementFromPoint(left + x, top - 5) === el)
  })
  expect(isPaper).toBe(true)
})
