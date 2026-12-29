// Черновик занятия «Подошли к 4-4» в «Разработке»: все шесть шагов от первого хода до «по памяти».
import type { Page } from '@playwright/test'
import { expect, test } from '../support/fixtures.ts'

const COLUMNS = 'ABCDEFGHJKLMNOPQRST'
/** Нажать пункт. Угол показан крупно: 11 линий, вся доска: 19. */
async function tap(page: Page, name: string, [left, top, lines] = [8, 0, 11]) {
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

test('занятие проходят от первого хода до варианта по памяти', async ({ open }) => {
  const page = await open({ hash: 'dev/corners' })
  const main = page.getByRole('main')
  const press = (name: string) => main.getByRole('button', { name, exact: true }).click()
  await expect(main.getByRole('heading', { level: 1 })).toHaveText('Подошли к 4-4')

  await tap(page, 'O17')
  await expect(main.getByRole('status')).toContainText('O17: так и ответим')
  await press('К разбору')

  await press('Следующий ход')
  await main.getByRole('button', { name: 'R15: Толкнуть камень' }).click()
  await expect(main.getByText('38 Basic Joseki, Косуги и Дэвис, с. 151–153')).toBeVisible()
  await press('Вернуться к варианту')
  for (let i = 0; i < 4; i++) await press('Следующий ход')
  await press('Сыграть самому')

  await expect(main.getByText('Ходят белые.')).toBeVisible()
  await expect(main.getByText('O17: Ответьте с другой стороны угла')).toBeVisible()
  await tap(page, 'O17')
  await expect(main.getByText('Займите главный пункт угла, 3-3.', { exact: false })).toBeVisible()
  await tap(page, 'R17')
  await press('Дальше')
  await tap(page, 'R14')
  await expect(main.getByText(/Скользните в угол/)).toBeVisible()
  await tap(page, 'S16')
  await expect(main.getByText(/Встаньте на стороне/)).toBeVisible()
  await tap(page, 'R11')
  await press('Дальше')
  await tap(page, 'R14')
  await tap(page, 'O16')
  await expect(main.getByText(/O16: так тоже можно, это «Ответить на линию выше»/)).toBeVisible()
  for (const point of ['O17', 'S16', 'R17', 'R11']) await tap(page, point)
  await press('К следующему шагу')

  await tap(page, 'Q17')
  await expect(main.getByRole('status')).toContainText('Q17. Теряет около 2,4')
  await tap(page, 'R16')
  await press('Дальше')
  await tap(page, 'R17')
  await press('Дальше')
  await tap(page, 'R11')
  await press('К следующему шагу')

  await tap(page, 'R15', [0, 0, 19])
  await press('Дальше')
  await tap(page, 'O17', [0, 0, 19])
  await press('К следующему шагу')

  // Первая попытка в левом нижнем углу: R14 там C6.
  await expect(main.getByText('Ходят белые.')).toBeVisible()
  for (const point of ['C6', 'F3', 'B4', 'C3', 'C9']) await tap(page, point, [0, 8, 11])
  await expect(main.getByText(/занятие пройдено/)).toBeVisible()
})

for (const [width, height] of [
  [1366, 768],
  [390, 844],
] as const)
  test(`черновик занятия помещается в окно ${width}×${height}`, async ({ open, page }) => {
    await page.setViewportSize({ width, height })
    await open({ hash: 'dev/corners' })
    const main = page.getByRole('main')
    await tap(page, 'O17')
    await main.getByRole('button', { name: 'К разбору' }).click()
    await main.getByRole('button', { name: 'Следующий ход' }).click()
    expect(await main.evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0)
  })
