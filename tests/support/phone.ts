// Стол на телефоне: доска внизу, лист над ней, кнопки под ней.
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
        return isStill && places[0].y + places[0].height <= places[1].y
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

/** Доска под листом и не мельче least, кнопки листа под доской и на экране. Возвращает место доски. */
export async function expectLowBoard(table: Table, least: number) {
  const { page, sheet } = table
  const size = page.viewportSize()!
  const wood = page.locator('[data-scene] canvas').last().locator('..')
  await settle(sheet, wood)
  const [above, board] = [await boxOf(sheet), await boxOf(wood)]
  expect(above.y, 'лист не заходит на верхний ряд').toBeGreaterThanOrEqual(52)
  expect(board.width, 'доска не мелкая').toBeGreaterThanOrEqual(least)
  expect(board.y + board.height, 'под доской место для кнопок').toBeLessThanOrEqual(size.height - 60)
  const main = sheet.locator('[data-main]')
  if (await main.count()) {
    const key = await boxOf(main)
    expect(key.y, 'кнопка под доской').toBeGreaterThanOrEqual(board.y + board.height)
    expect(key.y + key.height, 'под кнопкой отступ').toBeLessThanOrEqual(size.height - 16)
  }
  return board
}
