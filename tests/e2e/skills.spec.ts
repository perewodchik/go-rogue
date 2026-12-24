// Навыки в аккаунте: совет, темы, подробности. И мастерская.
import type { Page } from '@playwright/test'
import { expect, test } from '../support/fixtures.ts'
import { savedIn } from '../support/start.ts'
import { progressAt, STATES } from '../support/states.ts'
import { Table } from '../support/table.ts'

const main = (page: Page) => page.getByRole('main')
const row = (page: Page, name: RegExp) => main(page).getByRole('button', { name })
const MIXED = progressAt(24, 7, { skill: true, fix: 2 })

test('Н-4 совет: тема, причина и кнопка, которая сразу открывает задачи', async ({ open }) => {
  const page = await open({ hash: 'me/skills', state: MIXED })
  await expect(main(page).getByText('Сейчас полезнее всего')).toBeVisible()
  await expect(main(page).getByRole('heading', { level: 2 }).first()).toHaveText('Начало на 9×9')
  await expect(main(page).getByText(/^Пора освежить: последний верный ответ был/)).toBeVisible()
  await main(page).getByRole('button', { name: 'Решать смесь' }).click()
  await expect(new Table(page).board).toBeVisible()
})

test('Н-4 новичку совет ведёт на тропу', async ({ open }) => {
  const page = await open({ hash: 'me/skills', state: STATES[0]!.state })
  await main(page).getByRole('button', { name: 'На тропу' }).click()
  await expect(page).toHaveURL(/#trail/)
})

test('подробности темы: ступени, где дальше, учебник', async ({ open }) => {
  const page = await open({ hash: 'me/skills', state: MIXED })
  await expect(main(page).getByText('Как читать камни')).toBeVisible()
  await row(page, /^Лестница/).click()
  await expect(row(page, /^Лестница/)).toHaveAttribute('aria-expanded', 'true')
  await expect(main(page).getByText(/^Откроет урок «Лестница», Старый рынок/)).toBeVisible()
  await row(page, /^Атари/).click()
  await expect(row(page, /^Лестница/)).toHaveAttribute('aria-expanded', 'false')
  await expect(main(page).getByText(/^Считаем, когда можно снять чужие камни/)).toBeVisible()
  await main(page).getByRole('button', { name: 'Страница учебника' }).click()
  await expect(page).toHaveURL(/#book\/manual\/atari$/)
})

test('на узком экране подробности открываются под строкой и закрываются', async ({ open, page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await open({ hash: 'me/skills', state: MIXED })
  const read = main(page).getByRole('button', { name: 'Страница учебника' })
  await expect(read).toBeHidden()
  await row(page, /^Атари/).click()
  await expect(read).toBeVisible()
  await row(page, /^Атари/).click()
  await expect(read).toBeHidden()
})

test('М-2 мастерская: выбор виден на столе сразу и остаётся', async ({ open }) => {
  const page = await open({ hash: 'me/studio', state: MIXED })
  const unfold = (group: RegExp) => main(page).getByRole('button', { name: group }).click()
  const choose = (group: string, name: RegExp) =>
    main(page).getByRole('radiogroup', { name: group }).getByRole('radio', { name }).click()
  const board = new Table(page).board
  const look = async () => (await board.screenshot()).toString('base64')
  await expect(board).toBeVisible()
  const was = await look()
  const boards = main(page).getByRole('radiogroup', { name: 'Доска' }).getByRole('radio')
  await unfold(/^Доска/)
  await boards.nth(2).click()
  await expect(boards.nth(2)).toHaveAttribute('aria-checked', 'true')
  await expect.poll(look).not.toBe(was)
  await unfold(/^Цвета приложения/)
  await choose('Цвета приложения', /^Рынок/)
  await main(page).getByText('Координаты на доске').click()
  const { set } = (await savedIn(page)) as unknown as { set: Record<string, unknown> }
  expect(set).toMatchObject({ coords: true })
  expect(set['board']).not.toBe('kaya')
  expect(set['theme']).not.toBe('auto')
  await page.reload()
  await unfold(/^Доска/)
  await expect(boards.nth(2)).toHaveAttribute('aria-checked', 'true')
})

test('М-1 камни ставятся по очереди', async ({ open }) => {
  const page = await open({ hash: 'me/studio', state: MIXED })
  const { board } = new Table(page)
  await expect(board).toBeVisible()
  const box = (await board.boundingBox())!
  // Два пустых пункта в нижней части доски. Снимаем только середину пункта: остальная сцена живёт сама.
  const [first, second] = [
    { x: Math.round(box.width * 0.575), y: Math.round(box.height * 0.755) },
    { x: Math.round(box.width * 0.355), y: Math.round(box.height * 0.755) },
  ]
  const look = async ({ x, y }: { x: number; y: number }) =>
    (await page.screenshot({ clip: { x: box.x + x - 6, y: box.y + y - 6, width: 12, height: 12 } })).toString(
      'base64',
    )
  const [wood, otherWood] = [await look(first), await look(second)]
  await board.click({ position: first })
  await page.mouse.move(0, 0)
  await expect.poll(() => look(first)).not.toBe(wood)
  expect(await look(second)).toBe(otherWood)
  await board.click({ position: second })
  await page.mouse.move(0, 0)
  await expect.poll(() => look(second)).not.toBe(otherWood)
  await page.screenshot({ path: '.work/shots/studio-two.png' })
  expect(await look(second)).not.toBe(await look(first))
})
