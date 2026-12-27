// Стол на телефоне: где доска, где листы.
import { expect, type Locator } from '@playwright/test'
import type { Table } from './table.ts'

export const boxOf = async (what: Locator) => (await what.boundingBox())!

/** Окно сузилось, но стол перестраивается не сразу: ждём, пока верхнее встанет над нижним и всё замрёт. */
export async function settle(upper: Locator, lower: Locator): Promise<void> {
  let last = ''
  await expect
    .poll(
      async () => {
        const places = [await boxOf(upper), await boxOf(lower)] as const
        const isStill = last === JSON.stringify(places)
        last = JSON.stringify(places)
        return isStill && places[0].y + places[0].height <= places[1].y + 1
      },
      { intervals: [300], timeout: 10_000 },
    )
    .toBe(true)
}

/** Урок: доска сверху, лист под ней, главная кнопка целиком на экране и не у самого края. */
export async function expectHighBoard({ page, sheet }: Table, least: number): Promise<void> {
  const { height } = page.viewportSize()!
  const wood = page.locator('[data-scene] canvas').last().locator('..')
  await settle(wood, sheet)
  const [board, under] = [await boxOf(wood), await boxOf(sheet)]
  expect(board.y, 'доска под верхним рядом').toBeGreaterThanOrEqual(52)
  expect(board.width, 'доска не мелкая').toBeGreaterThanOrEqual(least)
  expect(under.y + under.height, 'под листом отступ').toBeLessThanOrEqual(height - 12)
  const main = sheet.locator('[data-main]')
  if (!(await main.count())) return
  const key = await boxOf(main)
  expect(key.y, 'кнопка на листе').toBeGreaterThanOrEqual(under.y)
  expect(key.y + key.height, 'под кнопкой отступ').toBeLessThanOrEqual(under.y + under.height - 14)
}

/** Партия: соперник над доской, человек и кнопки под ней, всё на экране. Возвращает место доски. */
export async function expectStage({ page, sheet }: Table, least: number) {
  const size = page.viewportSize()!
  const wood = page.locator('[data-scene] canvas').last().locator('..')
  const parts = sheet.locator('[data-part]')
  await settle(parts.first(), wood)
  await settle(wood, parts.last())
  const [above, board, below] = [await boxOf(parts.first()), await boxOf(wood), await boxOf(parts.last())]
  expect(above.y, 'лист не выше экрана').toBeGreaterThanOrEqual(0)
  expect(board.width, 'доска не мелкая').toBeGreaterThanOrEqual(least)
  // Дерево нарочно выходит за края: линии и камни при этом видны целиком.
  expect(board.x, 'доска не за краем').toBeGreaterThanOrEqual(-8)
  expect(board.x + board.width).toBeLessThanOrEqual(size.width + 8)
  expect(below.y + below.height, 'кнопки на экране').toBeLessThanOrEqual(size.height)
  for (const part of [parts.first(), parts.last()])
    expect(await part.evaluate((el) => el.scrollHeight - el.clientHeight), 'не прокручивается').toBeLessThan(
      2,
    )
  return board
}
