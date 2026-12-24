// Замечания хозяина 24.12.2026. Здесь приложение нарочно выглядит не так, как прототип.
import type { Locator, Page } from '@playwright/test'
import { target } from '../support/app.ts'
import { expect, type Open, test } from '../support/fixtures.ts'
import { OPEN, savedGame } from '../support/matches.ts'
import { progressAt } from '../support/states.ts'

test.skip(target === 'old', 'в прототипе этого нет')
const main = (page: Page) => page.getByRole('main')
const FAR = progressAt(30, 1)
const WIDTHS = [1920, 1481, 1300, 1071, 820, 390]
const DISTRICTS = ['tea', 'market', 'temple', 'port', 'school', 'salon']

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
    test.slow()
    const page = await open({ state: FAR, hash: 'trail/tea', lang })
    for (const width of WIDTHS)
      for (const district of DISTRICTS) {
        await visit(page, district, width)
        const title = main(page).getByRole('heading', { level: 1 })
        await expect.soft.poll(offCenter(title), `${district} ${width}`).toBeLessThan(1)
      }
  })

test('Замечания 7 и 4: карточка «Дальше по дороге» у самых ворот, рядом с ними или сразу под ними', async ({
  open,
}) => {
  test.slow()
  const page = await open({ state: FAR, hash: 'trail/tea' })
  for (const width of WIDTHS)
    for (const district of DISTRICTS.slice(0, -1)) {
      await visit(page, district, width)
      const [card, door] = [main(page).locator('[data-ticket]'), main(page).locator('[data-door]')]
      if (width > 760) {
        const [one, two] = [(await card.boundingBox())!, (await door.boundingBox())!]
        const gap = Math.max(one.x - two.x - two.width, two.x - one.x - one.width)
        expect.soft(gap, `зазор ${district} ${width}`).toBeGreaterThan(60)
        expect.soft(gap, `зазор ${district} ${width}`).toBeLessThan(130)
        const level = one.y + one.height / 2 - two.y - two.height / 2
        expect.soft(Math.abs(level), `высота ${district} ${width}`).toBeLessThan(80)
      } else {
        for (const part of [card, door])
          await expect.soft.poll(offCenter(part), `${district} ${width}`).toBeLessThan(8)
        const drop = (await card.boundingBox())!.y - (await door.boundingBox())!.y
        expect.soft(drop, `высота ${district} ${width}`).toBeLessThan(290)
      }
    }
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
  const resume = main(page).getByRole('button', { name: /ждёт за доской/ })
  const drop = main(page).getByRole('button', { name: 'Убрать незаконченную партию' })
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 866 })
    const [top, box, cross] = [
      (await tabs.boundingBox())!,
      (await resume.boundingBox())!,
      (await drop.boundingBox())!,
    ]
    expect.soft(box.y, `под вкладками, ${width}`).toBeGreaterThanOrEqual(top.y + top.height)
    expect.soft(box.height, `не больше двух строк, ${width}`).toBeLessThan(50)
    expect.soft(cross.x, `крестик рядом, ${width}`).toBeGreaterThanOrEqual(box.x + box.width)
    expect.soft(Math.min(cross.width, cross.height)).toBeGreaterThanOrEqual(44)
  }
  await drop.click()
  await expect(resume).toHaveCount(0)
})

for (const lang of ['ru', 'en', 'zh'])
  test(`Замечание 9: название района на карточке в одну строку, ${lang}`, async ({ open }) => {
    const page = await open({ hash: 'play', state: FAR, lang })
    const names = main(page).locator('section h3')
    for (const width of [...WIDTHS, 1240, 761, 360, 320]) {
      await page.setViewportSize({ width, height: 866 })
      const bad = () =>
        names.evaluateAll((all) =>
          all
            .filter((name) => name.scrollWidth > name.clientWidth || name.clientHeight > 30)
            .map((name) => name.textContent),
        )
      await expect.soft.poll(bad, `${width}`).toEqual([])
    }
  })

test('Замечание 9: у закрытых соперников замок, а чтецу сказано почему', async ({ open }) => {
  const page = await open({ hash: 'play', state: progressAt(0, 1) })
  await expect(main(page).getByText('ещё впереди')).toHaveCount(0)
  const seat = main(page).getByRole('button', { name: 'Виктор' })
  await expect(seat).toBeDisabled()
  await expect(seat).toHaveAccessibleDescription('Вы ещё не встретились')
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

test('Замечание 12: страницы учебника отмечаются прочитанными и забываются', async ({ open, page }) => {
  const { panel, press } = await openBook(open, page)
  await press('Прочитать весь учебник')
  const all = (await saved(page)).read
  expect(all).toBeGreaterThan(20)
  await panel
    .getByRole('button', { name: /^Забыть: / })
    .first()
    .click()
  expect((await saved(page)).read).toBeLessThan(all)
  await press('Забыть весь учебник')
  expect((await saved(page)).read).toBe(0)
})
