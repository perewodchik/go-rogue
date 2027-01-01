// Сборники на жизнь и смерть за столом: решить задачу до конца верными ходами.
import { lifeMoves, loadLifeAnswers } from '../../packages/content/src/index.ts'
import { expect } from './fixtures.ts'
import type { Table } from './table.ts'

export const answers = await loadLifeAnswers('cho')

/**
 * Ждёт, пока белые ответят: курсор над пустым местом доски, и стол снова пускает туда камень.
 * На телефоне низ доски закрыт листом, поэтому пробуем и места повыше.
 */
export async function awaitTurn(table: Table): Promise<void> {
  const { x, y, width, height } = (await table.board.boundingBox())!
  await expect(async () => {
    for (const share of [0.8, 0.4]) {
      await table.page.mouse.move(x + width / 2, y + height * share)
      if ((await table.board.getAttribute('data-can')) !== null) return
    }
    throw new Error('Стол ещё не пускает камень')
  }).toPass({ intervals: [100], timeout: 5000 })
}
/** Решает задачу верными ходами до кнопки «Дальше» или итога. */
export async function solve(table: Table, n: number, from = answers): Promise<void> {
  const turns = from.get(n)!
  for (let at = 0; ;) {
    const [point] = lifeMoves(turns[at]!)
    await awaitTurn(table)
    await expect(table.sheet.getByText('Ход чёрных', { exact: true })).toBeVisible()
    await table.tap(point!)
    const { next } = Object.entries(turns[at]!).find(([points]) => points.split(' ').includes(point!))![1]
    if (next === undefined) return
    at = next
    await expect(table.sheet.getByText('Верно. Белые сопротивляются, продолжайте.')).toBeVisible()
  }
}
