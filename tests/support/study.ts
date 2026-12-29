// Окно анализа для сценариев: где оно, что в нём нажать и куда его тянуть.
import { expect, type Page } from '@playwright/test'

export const study = (page: Page) => page.getByRole('dialog', { name: 'Анализ', exact: true })
export const key = (page: Page, name: string | RegExp) =>
  study(page).getByRole('button', { name, exact: true })
export const start = (page: Page) => page.getByRole('button', { name: 'Открыть анализ' }).first()
export const board = (page: Page) => study(page).getByRole('application')
/** Ходы на карте вместе с начальной позицией. */
export const moves = (page: Page) =>
  study(page).getByRole('group', { name: 'Ходы и ветки' }).getByRole('button')
/** Раздел под ходами. Окно помнит последний. */
export const part = (page: Page, name: 'Оценка' | 'Ветки' | 'Доска') =>
  study(page).getByRole('tab', { name }).click()
export const boxOf = async (page: Page) => (await study(page).boundingBox())!

/** Нажимает на доску анализа: доля ширины и высоты дерева от середины. */
export async function put(page: Page, right: number, down: number): Promise<void> {
  const box = (await board(page).boundingBox())!
  const side = Math.min(box.width, box.height)
  await page.mouse.click(box.x + box.width / 2 + right * side, box.y + box.height / 2 + down * side)
}
export async function drag(page: Page, from: [number, number], by: [number, number]): Promise<void> {
  await page.mouse.move(...from)
  await page.mouse.down()
  await page.mouse.move(from[0] + by[0] / 2, from[1] + by[1] / 2)
  await page.mouse.move(from[0] + by[0], from[1] + by[1])
  await page.mouse.up()
}

/** Окно доехало и стоит. */
export const stands = (page: Page, box: Partial<Awaited<ReturnType<typeof boxOf>>>) =>
  expect.poll(() => boxOf(page)).toMatchObject(box)
