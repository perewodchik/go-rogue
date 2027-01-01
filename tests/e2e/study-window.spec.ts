// Окно анализа на компьютере: летает, прилипает, сворачивается, карта веток прокручивается.
import type { Page } from '@playwright/test'
import { expect, test } from '../support/fixtures.ts'
import { board, boxOf, drag, key, moves, part, put, stands, start, study } from '../support/study.ts'

const COURSE = 'drills/course/growth'

/** Взять за шапку и отпустить указатель в этой точке экрана. */
async function carry(page: Page, to: [number, number]): Promise<void> {
  const { x, y } = await boxOf(page)
  await drag(page, [x + 60, y + 24], [to[0] - x - 60, to[1] - y - 24])
}
test('РД-8 окно: прилипает к полям, растёт вместе с доской, место помнится', async ({ open }) => {
  const page = await open({ hash: COURSE })
  await page.setViewportSize({ width: 1366, height: 900 })
  await start(page).click()
  await stands(page, { x: 946, y: 116, width: 404, height: 736 })
  // Нажатие с дрогнувшей рукой окно не сдвигает.
  await drag(page, [1006, 147], [-3, 2])
  await stands(page, { x: 946, y: 116 })
  await drag(page, [1006, 147], [-400, -50])
  await stands(page, { x: 546, y: 66, width: 404 })
  await drag(page, [546, 400], [-40, 0])
  await stands(page, { x: 506, width: 444 })
  const sized = await boxOf(page)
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
  await stands(page, { width: 404, height: 736 })
  await carry(page, [600, 1])
  await stands(page, { y: 29, height: 842 })
  await key(page, 'Сделать меньше').click()
  await stands(page, { height: 736 })

  await carry(page, [600, 899])
  await stands(page, { y: 848, width: 300, height: 44 })
  await expect(board(page)).toHaveCount(0)
  // Полоску носят по экрану, и сама она не раскрывается.
  await carry(page, [400, 300])
  await stands(page, { x: 340, y: 276, width: 300, height: 44 })
  await study(page).getByRole('heading').click()
  await stands(page, { height: 736 })
  // Передумали на полпути: Escape возвращает окно, а не закрывает его.
  const { x, y } = await boxOf(page)
  await page.mouse.move(x + 60, y + 24)
  await page.mouse.down()
  await page.mouse.move(300, 300, { steps: 3 })
  await page.keyboard.press('Escape')
  await page.mouse.up()
  await stands(page, { x, y })
})

test('РД-8 окно: крупное и колонка в руке не уменьшаются', async ({ open }) => {
  const page = await open({ hash: COURSE })
  await page.setViewportSize({ width: 1366, height: 900 })
  await start(page).click()
  await key(page, 'Во весь экран').click()
  await expect.poll(async () => (await boxOf(page)).width).toBeGreaterThan(1000)
  await page.waitForTimeout(300)
  const { x, y, width, height } = await boxOf(page)
  await drag(page, [x + 60, y + 24], [500, 200])
  await stands(page, { x: x + 500, y: y + 200, width, height })
  // Размер и место помнятся.
  await page.keyboard.press('Escape')
  await start(page).click()
  await stands(page, { x: x + 500, y: y + 200, width, height })
  await drag(page, [x + 560, y + 224], [-500, -200])
  await stands(page, { y, width, height })

  await key(page, 'Прикрепить к краю').click()
  await stands(page, { x: 954, y: 8, width: 404, height: 884 })
  await drag(page, [1014, 32], [-400, 0])
  await stands(page, { x: 554, y: 8, width: 404, height: 884 })
})

test('РД-3 карта веток: партия лежит строками по десять ходов, её тянут, и на ход при этом не прыгает', async ({
  open,
}) => {
  const page = await open({ hash: COURSE })
  await page.setViewportSize({ width: 1920, height: 911 })
  await start(page).click()
  await part(page, 'Ветки')
  await page.keyboard.press('End')
  for (let k = 0; k < 24; k++) await put(page, -0.4 + (k % 9) * 0.1, k < 9 ? -0.4 : k < 18 ? 0.4 : 0.3)
  const tree = study(page).getByRole('group', { name: 'Ходы и ветки' })
  // Вбок карта не уходит: длинная партия складывается вниз.
  expect(await tree.evaluate((map) => map.scrollWidth - map.clientWidth)).toBeLessThanOrEqual(0)
  const rows = await moves(page).evaluateAll(
    (all) => new Set(all.map((move) => Math.round(move.getBoundingClientRect().top))).size,
  )
  expect(rows).toBeGreaterThan(2)
  // Ход, который на доске, виден на карте целиком.
  const last = moves(page).and(page.locator('[aria-current]'))
  await expect(last.locator('circle').first()).toBeInViewport({ ratio: 1 })
  const top = () => tree.evaluate((map) => map.scrollTop)
  await tree.evaluate((map) => map.scrollTo({ top: 0 }))
  const at = await last.getAttribute('aria-label')
  const box = (await tree.boundingBox())!
  await drag(page, [box.x + 100, box.y + box.height / 2], [0, -15])
  await expect.poll(top).toBe(15)
  await expect(last).toHaveAttribute('aria-label', at!)
})
