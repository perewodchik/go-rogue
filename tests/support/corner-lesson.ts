// Как в тестах играют занятия курса «Углы»: нажать пункт, сыграть линию, ответить на вопрос.
import { expect, type Page } from '@playwright/test'
import {
  gradeOf,
  type Part,
  type Question,
  type Turn,
  turnMoves,
} from '../../apps/web/src/features/course/corners/line.ts'

const COLUMNS = 'ABCDEFGHJKLMNOPQRST'
/** Нажать пункт. Угол показан крупно: 11 линий, вся доска: 19. */
export async function tap(page: Page, name: string, [left, top, lines] = [8, 0, 11]) {
  const board = page.getByRole('main').getByRole('img').and(page.locator('[class*=canvas]')).first()
  await board.scrollIntoViewIfNeeded()
  const position = await board.evaluate(
    (element, [x, y, lines]) => {
      const { width, height } = element.getBoundingClientRect()
      // Те же доли, что у доски: поле 1,06 клетки, торец и тень снизу.
      const across = lines! - 1 + 1.06 * 2
      const cell = Math.min(width / (across * 1.03), height / (across * 1.066))
      const board = across * cell
      return {
        x: (width - board) / 2 + (1.06 + x!) * cell,
        y: (height - board * 1.036) / 2 + (1.06 + y!) * cell,
      }
    },
    [COLUMNS.indexOf(name[0]!) - left!, 19 - Number(name.slice(1)) - top!, lines!],
  )
  await board.click({ position })
}

const CORNERS = [
  [8, 0, 11],
  [0, 0, 11],
  [8, 8, 11],
  [0, 8, 11],
] as const
/** Угол доски, который показан при этом повороте. */
const cornerAt = (moves: string): [number, number, number] => {
  const [name] = moves.split(' ')
  const isRight = COLUMNS.indexOf(name![0]!) > 9
  return [...CORNERS[(isRight ? 0 : 1) + (Number(name!.slice(1)) > 9 ? 0 : 2)]!]
}
export const main = (page: Page) => page.getByRole('main')
export const press = (page: Page, name: string) =>
  main(page).getByRole('button', { name, exact: true }).click()
export const myTurn = (page: Page) => expect(main(page).getByText(/^Ходят (белые|чёрные)\.$/)).toBeVisible()

/** Сыграть линию за те ходы, которые достались ученику. */
export async function play(page: Page, part: Part, turn: number, mine: (at: number) => boolean) {
  const line = turnMoves(part.moves.map(({ point }) => point).join(' '), turn as Turn).split(' ')
  for (const [at, point] of line.entries()) {
    if (!mine(at)) continue
    await expect(main(page).getByRole('img', { name: `ход ${at} из ${line.length}` })).toBeVisible()
    await myTurn(page)
    await tap(page, point, cornerAt(line[0]!))
  }
}
/** Первый хороший ответ на вопрос. */
export async function solve(page: Page, { answers }: Question) {
  const [point] = answers.find((own) => gradeOf(own) === 'good')!.points.split(' ')
  await main(page)
    .getByRole('group', { name: 'Варианты ответа' })
    .getByRole('button', { name: point! })
    .click()
  await expect(main(page).getByRole('status')).toContainText('ход')
  await press(page, 'Далее')
}
