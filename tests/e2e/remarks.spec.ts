// Замечания хозяина 24.12.2026.
import type { Locator, Page } from '@playwright/test'
import { expect, type Open, test } from '../support/fixtures.ts'
import { OPEN, savedGame } from '../support/matches.ts'
import { progressAt } from '../support/states.ts'

const main = (page: Page) => page.getByRole('main')
const FAR = progressAt(30, 1)
const WIDTHS = [1920, 1481, 1300, 1071, 820, 390]
const DISTRICTS = ['tea', 'market', 'temple', 'port', 'school', 'salon', 'hall']

/**
 * Насколько середина ушла от середины окна.
 * Пока грузится шрифт, дорога перекладывается: меряем, пока не уляжется.
 */
const offCenter = (locator: Locator) => async () => {
  const box = await locator.boundingBox()
  return box ? Math.abs(box.x + box.width / 2 - locator.page().viewportSize()!.width / 2) : NaN
}
/** Открывает район и раскладывает его под ширину. */
async function visit(page: Page, district: string, width: number) {
  await page.setViewportSize({ width, height: 866 })
  await page.goto(page.url().replace(/#.*/, `#trail/${district}`))
  await page.reload()
  await main(page).getByRole('heading', { level: 1 }).waitFor()
}

for (const lang of ['ru', 'en'])
  test(`Замечание 1: название района под серединой меню, ${lang}`, async ({ open }) => {
    test.setTimeout(180_000)
    const page = await open({ state: FAR, hash: 'trail/tea', lang })
    for (const width of WIDTHS)
      for (const district of DISTRICTS) {
        await visit(page, district, width)
        const title = main(page).getByRole('heading', { level: 1 })
        await expect.soft.poll(offCenter(title), `${district} ${width}`).toBeLessThan(1)
      }
  })

test('Ворота посередине страницы, табличка «Дальше по дороге» прямо над крышей', async ({ open }) => {
  test.setTimeout(180_000)
  const page = await open({ state: FAR, hash: 'trail/tea' })
  for (const width of WIDTHS)
    for (const district of DISTRICTS.slice(0, -1)) {
      await visit(page, district, width)
      const [sign, door] = [main(page).locator('[data-sign]'), main(page).locator('[data-door]')]
      for (const part of [sign, door])
        await expect.soft.poll(offCenter(part), `${district} ${width}`).toBeLessThan(8)
      const roof = main(page).locator('[data-gate] svg').first()
      const [one, two] = [(await sign.boundingBox())!, (await roof.boundingBox())!]
      const gap = two.y - one.y - one.height
      expect.soft(gap, `зазор ${district} ${width}`).toBeGreaterThanOrEqual(0)
      expect.soft(gap, `зазор ${district} ${width}`).toBeLessThan(30)
      expect.soft(one.x, `табличка на странице, ${district} ${width}`).toBeGreaterThanOrEqual(0)
      expect.soft(one.x + one.width, `табличка на странице, ${district} ${width}`).toBeLessThanOrEqual(width)
    }
})

test('Под указателем и с клавиатуры ворота открываются и зовут дальше', async ({ open }) => {
  const page = await open({ state: FAR, hash: 'trail/port' })
  const gate = main(page).locator('[data-gate]')
  const offer = gate.getByText('Заглянуть вперёд')
  await gate.scrollIntoViewIfNeeded()
  await page.mouse.move(2, 2)
  await expect(gate.getByText('Горная школа')).toBeVisible()
  await expect(offer).toBeHidden()
  await gate.hover()
  await expect(offer).toBeVisible()
  await page.mouse.move(2, 2)
  await expect(offer).toBeHidden()
  await page.keyboard.press('Tab')
  await gate.focus()
  await expect(offer).toBeVisible()
  await gate.press('Enter')
  await expect(main(page).getByRole('heading', { level: 1 })).toHaveText('Горная школа')
})

test('Мастерская: один раздел за раз, открытая вкладка помнится', async ({ open }) => {
  const page = await open({ state: FAR, hash: 'me/studio' })
  const tabs = { Стол: ['Стол'], 'Доска и камни': ['Доска', 'Камни'] }
  for (const [tab, names] of Object.entries(tabs)) {
    await main(page).getByRole('tab', { name: tab, exact: true }).click()
    await expect(main(page).getByRole('radiogroup', { name: /^(Стол|Доска|Камни)$/ })).toHaveCount(
      names.length,
    )
    for (const name of names) {
      const second = main(page).getByRole('radiogroup', { name, exact: true }).getByRole('radio').nth(1)
      await second.click()
      await expect(second).toHaveAttribute('aria-checked', 'true')
    }
  }
  await main(page).getByRole('tab', { name: 'Навыки' }).click()
  await main(page).getByRole('tab', { name: 'Мастерская' }).click()
  await expect(main(page).getByRole('tab', { name: 'Доска и камни', exact: true })).toHaveAttribute(
    'aria-selected',
    'true',
  )
})

test('Черновик записок в «Разработке» ведёт к тем же запискам в книге', async ({ open }) => {
  const page = await open({ state: FAR, hash: 'dev/notes' })
  await main(page).getByRole('radio', { name: 'Все готовые' }).click()
  await main(page).locator('[data-note]', { hasText: 'Лестница Ли Седоля' }).click()
  await expect(main(page).getByRole('heading', { level: 1 })).toHaveText('Лестница Ли Седоля')
  const figures = main(page).locator('button[aria-pressed]', { hasText: /ходы/i })
  await expect(figures.first()).toHaveAttribute('aria-pressed', 'true')
  await figures.nth(1).click()
  await expect(figures.nth(1)).toHaveAttribute('aria-pressed', 'true')
  await main(page).getByRole('button', { name: 'Все записки' }).click()
  await expect(main(page).getByRole('heading', { level: 1 })).toHaveText('Записки')
  await main(page).getByRole('link', { name: 'Открыть в «Знаниях»' }).click()
  await expect(page).toHaveURL(/#book\/notes/)
})

const waiting = (count: number) =>
  Object.fromEntries(
    Array.from({ length: count }, (_, i) => {
      const game = savedGame(OPEN.goro)
      return [`free${i}`, { ...game, D: { ...game.D, id: `free${i}` } }]
    }),
  )

test('Замечание 6: ожидающая партия в своей строке, крестик отдельно', async ({ open }) => {
  const page = await open({ hash: 'play', state: { ...FAR, open: waiting(1) } })
  const tabs = main(page).getByRole('tablist')
  const resume = main(page).getByRole('button', { name: /Ваш ход/ })
  const drop = main(page).getByRole('button', { name: /Убрать партию/ })
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 866 })
    const [top, box, cross] = [
      (await tabs.boundingBox())!,
      (await resume.boundingBox())!,
      (await drop.boundingBox())!,
    ]
    expect.soft(box.y + box.height, `над вкладками, ${width}`).toBeLessThanOrEqual(top.y)
    expect.soft(cross.x, `крестик рядом, ${width}`).toBeGreaterThanOrEqual(box.x + box.width)
    expect.soft(Math.min(cross.width, cross.height)).toBeGreaterThanOrEqual(44)
  }
  await drop.click()
  await main(page).getByRole('button', { name: 'Убрать', exact: true }).click()
  await expect(resume).toHaveCount(0)
})

test('Замечание 9: у закрытых соперников замок, а чтецу сказано почему', async ({ open }) => {
  const page = await open({ hash: 'play', state: progressAt(0, 1) })
  await expect(main(page).getByText('ещё впереди')).toHaveCount(0)
  const seat = main(page).getByRole('radio', { name: 'Виктор' })
  await expect(seat).toBeDisabled()
  await expect(seat).toHaveAccessibleDescription('Встретите на тропе')
  await expect(seat.locator('svg')).toBeVisible()
})

async function openBook(open: Open, page: Page) {
  await open({ hash: 'book/notes', state: { ...FAR, notes: [], read: {} } })
  const panel = page.getByRole('complementary', { name: 'Отладка' })
  await expect(async () => {
    await page.keyboard.press('F1')
    await expect(panel).toBeVisible({ timeout: 700 })
  }).toPass()
  const press = (name: string) => panel.getByRole('button', { name, exact: true }).click()
  await press('Книга')
  return { panel, press }
}
const saved = (page: Page) =>
  page.evaluate(() => {
    const { notes, read } = JSON.parse(localStorage.getItem('tropa.v1')!) as { notes: string[]; read: object }
    return { notes: notes.length, read: Object.keys(read).filter((id) => id.startsWith('manual/')).length }
  })

test('Замечание 12: панель открывает записки все, по районам и по одной', async ({ open, page }) => {
  const { panel, press } = await openBook(open, page)
  await press('Открыть все записки')
  const all = (await saved(page)).notes
  expect(all).toBeGreaterThan(5)
  await press('Убрать: Чайная у станции')
  const some = (await saved(page)).notes
  expect(some).toBeLessThan(all)
  await press('Убрать все записки')
  expect((await saved(page)).notes).toBe(0)
  await panel.getByRole('button', { name: 'Список' }).first().click()
  await panel.getByRole('checkbox').first().check()
  expect((await saved(page)).notes).toBe(1)
  await panel.getByRole('checkbox').first().uncheck()
  expect((await saved(page)).notes).toBe(0)
  await press('Открыть: Чайная у станции')
  expect((await saved(page)).notes).toBe(all - some)
})

test('Замечание 12: страницы справочника отмечаются прочитанными и забываются', async ({ open, page }) => {
  const { panel, press } = await openBook(open, page)
  await press('Прочитать весь справочник')
  const all = (await saved(page)).read
  expect(all).toBeGreaterThan(20)
  await panel
    .getByRole('button', { name: /^Забыть: / })
    .first()
    .click()
  expect((await saved(page)).read).toBeLessThan(all)
  await press('Забыть весь справочник')
  expect((await saved(page)).read).toBe(0)
})
