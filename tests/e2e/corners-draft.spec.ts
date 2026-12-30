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

  // «Далее» стоит с самого начала, но до конца шага погашена.
  await expect(main.getByRole('button', { name: 'Далее', exact: true })).toBeDisabled()
  await tap(page, 'O17')
  await expect(main.getByRole('status')).toContainText('O17: так и ответим')
  await press('Далее')

  await press('Следующий ход')
  await main.getByRole('button', { name: 'R15: Толкнуть камень' }).click()
  await expect(main.getByText('Ходы: R15, Q14, O16')).toBeVisible()
  await press('Вернуться к варианту')
  await expect(main.getByRole('button', { name: 'Далее', exact: true })).toBeDisabled()
  for (let i = 0; i < 4; i++) await press('Следующий ход')
  await expect(main.getByRole('button', { name: 'Следующий ход' })).toBeDisabled()
  await press('Далее')

  await expect(main.getByText('Ходят белые.')).toBeVisible()
  await expect(main.getByText('O17: Ответьте с другой стороны угла')).toBeVisible()
  await tap(page, 'O17')
  await expect(main.getByText('Займите главный пункт угла, 3-3.', { exact: false })).toBeVisible()
  await tap(page, 'R17')
  await press('Далее')
  await expect(main.getByText(/Скользните в угол/)).toBeVisible()
  await tap(page, 'S16')
  await expect(main.getByText(/Встаньте на стороне/)).toBeVisible()
  await tap(page, 'R11')
  await press('Далее')
  await expect(main.getByText('Ходят белые.')).toBeVisible()
  await tap(page, 'O16')
  await expect(main.getByText(/O16: так тоже можно, это «Ответить на линию выше»/)).toBeVisible()
  for (const point of ['O17', 'S16', 'R17', 'R11']) await tap(page, point)
  await press('Далее')

  // Пункт без буквы не принимается.
  await tap(page, 'P17')
  await expect(main.getByRole('status')).toHaveCount(0)
  await tap(page, 'Q17')
  await expect(main.getByRole('status')).toContainText('Q17. Теряет около 2,4')
  await main.getByRole('button', { name: 'R16' }).click()
  await expect(main.getByRole('status')).toContainText('R16. Лучший ход')
  // После верного хода на ошибочный не перейти.
  await tap(page, 'Q17')
  await expect(main.getByRole('status')).toContainText('R16. Лучший ход')
  await expect(main.getByRole('group', { name: 'Варианты ответа' })).toBeHidden()
  await press('Далее')
  await tap(page, 'R17')
  await press('Далее')
  await tap(page, 'R11')
  await press('Далее')

  await tap(page, 'R15', [0, 0, 19])
  await press('Далее')
  await tap(page, 'O17', [0, 0, 19])
  await press('Далее')

  // Три чистых прохода в разных углах. Первый ход программа ставит сама, ошибка проход не засчитывает.
  const rounds: [string[], [number, number, number]][] = [
    [
      ['F3', 'B4', 'C3', 'C9'],
      [0, 8, 11],
    ],
    [
      ['C14', 'D18', 'C17', 'J17'],
      [0, 0, 11],
    ],
    [
      ['O3', 'S4', 'R3', 'R9'],
      [8, 8, 11],
    ],
  ]
  for (const [i, [points, corner]] of rounds.entries()) {
    await expect(main.getByText(`${i + 1} из 3`)).toBeVisible()
    await expect(main.getByText(i % 2 ? 'Ходят белые.' : 'Ходят чёрные.')).toBeVisible()
    for (const point of points) await tap(page, point, corner)
    if (i < 2) await press('Далее')
  }
  await expect(main.getByText(/Три раза без ошибок, занятие пройдено/)).toBeVisible()
  // Заново не зовём, «Далее» ведёт на второе занятие.
  await press('Далее')
  await expect(main.getByRole('heading', { level: 1 })).toHaveText('Вошли на 3-3')
  await expect(main.getByRole('group', { name: 'Шаг 1 из 6' })).toBeVisible()
})

test('второе занятие проходят целиком, дальше идти пока некуда', async ({ open }) => {
  const page = await open({ hash: 'dev/corners/2' })
  const main = page.getByRole('main')
  const press = (name: string) => main.getByRole('button', { name, exact: true }).click()
  const says = (text: string) => expect(main.getByRole('status')).toContainText(text)

  await tap(page, 'Q17')
  await says('Q17: так тоже играют, это «Закрыть сверху»')
  await press('Далее')

  for (let i = 0; i < 3; i++) await press('Следующий ход')
  // Две ветки начинаются одним ходом.
  await main.getByRole('button', { name: 'P17: Построить стену' }).click()
  await expect(main.getByText('Ходы: P17, P18, O17, O18, N17, N18, M17')).toBeVisible()
  await press('Вернуться к варианту')
  await main.getByRole('button', { name: 'P17: Забрать угол' }).click()
  await expect(main.getByText('Ходы: P17, P18, O18, O17, P16, N18, Q18, O19, R18')).toBeVisible()
  await press('Вернуться к варианту')
  for (let i = 0; i < 2; i++) await press('Следующий ход')
  await press('Далее')

  // Первые два хода ставит программа: закрывать угол можно с двух сторон.
  for (const points of [['P16'], ['Q17', 'O18'], ['Q17', 'P16', 'O18']]) {
    for (const point of points) {
      await expect(main.getByText(/^Ходят (белые|чёрные)\.$/)).toBeVisible()
      await tap(page, point)
    }
    await press('Далее')
  }

  for (const point of ['P17', 'P16', 'Q17']) {
    await tap(page, point)
    await says('Лучший ход')
    await press('Далее')
  }
  for (const point of ['R16', 'Q17']) {
    await tap(page, point, [0, 0, 19])
    await says('Лучший ход')
    await press('Далее')
  }

  const rounds: [string[], [number, number, number]][] = [
    [
      ['D3', 'E4', 'F2'],
      [0, 8, 11],
    ],
    [
      ['C16', 'D15', 'B14'],
      [0, 0, 11],
    ],
    [
      ['Q3', 'P4', 'O2'],
      [8, 8, 11],
    ],
  ]
  for (const [i, [points, corner]] of rounds.entries()) {
    await expect(main.getByText(`${i + 1} из 3`)).toBeVisible()
    await expect(main.getByText(/^Ходят (белые|чёрные)\.$/)).toBeVisible()
    for (const point of points) await tap(page, point, corner)
    if (i < 2) await press('Далее')
  }
  await says('Дальше занятие 3, «Клещи», но оно ещё не готово')
  await expect(main.getByRole('button', { name: 'Далее', exact: true })).toBeDisabled()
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
    await main.getByRole('button', { name: 'Далее' }).click()
    await main.getByRole('button', { name: 'Следующий ход' }).click()
    expect(await main.evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0)
  })

test('на телефоне кнопки разбора равны, «Далее» не на месте «Следующего хода», источники в окне', async ({
  open,
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await open({ hash: 'dev/corners' })
  const main = page.getByRole('main')
  const button = (name: string) => main.getByRole('button', { name, exact: true })
  await tap(page, 'O17')
  await button('Далее').click()
  for (let i = 0; i < 5; i++) await button('Следующий ход').click()
  const [back, step, next] = await Promise.all(
    ['Назад', 'Следующий ход', 'Далее'].map(async (name) => (await button(name).boundingBox())!),
  )
  expect([back!.width, back!.height]).toEqual([step!.width, step!.height])
  expect(next!.height).toBe(step!.height)
  expect(next!.y).toBeGreaterThan(step!.y + step!.height + 44)

  const source = main.getByRole('link', { name: 'Joseki Choice' })
  await expect(source).toBeHidden()
  await button('Источники').click()
  await expect(source).toBeVisible()
  await expect(main.getByText('38 Basic Joseki, Косуги и Дэвис, с. 151–153')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(source).toBeHidden()
  await expect(main.getByRole('heading', { level: 1 })).toHaveText('Подошли к 4-4')
})

test('на компьютере занятие видно целиком, а под мышкой виден камень там, куда можно сходить', async ({
  open,
  page,
}) => {
  await page.setViewportSize({ width: 1629, height: 803 })
  await open({ hash: 'dev/corners' })
  const main = page.getByRole('main')
  const button = (name: string) => main.getByRole('button', { name, exact: true })
  const board = main
    .locator('[class*=board]')
    .filter({ has: page.getByRole('img') })
    .first()
  const source = async () => {
    const box = (await button('Источники').boundingBox())!
    return box.y + box.height
  }
  await expect(board).toHaveCSS('cursor', 'auto')
  const { x, y, width } = (await board.boundingBox())!
  await page.mouse.move(x + width * 0.3, y + width * 0.6)
  await expect(board).toHaveCSS('cursor', 'pointer')
  await page.mouse.move(x - 20, y)
  await expect(board).toHaveCSS('cursor', 'auto')

  const bottom = await source()
  expect(bottom).toBeLessThan(803)
  await tap(page, 'O17')
  await button('Далее').click()
  // Слова разной длины, а низ карточки стоит на месте.
  for (let i = 0; i < 5; i++) {
    await button('Следующий ход').click()
    expect(await source()).toBeCloseTo(bottom, 0)
  }
})
